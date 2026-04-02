const express = require('express');
const auth = require('../middleware/auth');
const User = require('../models/User');

const router = express.Router();

const buildStudyPlan = (profile) => {
  const subjects = Array.isArray(profile.subjects) ? profile.subjects : [];
  const validSubjects = subjects.filter((subject) => subject.name && subject.name.trim());

  const subjectPlans = validSubjects.map((subject) => {
    const past = Number(subject.pastScore) || 0;
    const goal = Number(subject.goalScore) || 75;
    const gap = Math.max(0, goal - past);
    const hours = Math.min(5, Math.max(2, Math.ceil(gap / 12) + 1));

    return {
      name: subject.name,
      syllabus: subject.syllabus || 'Review key topics',
      pastScore: past,
      goalScore: goal,
      gap,
      hours,
    };
  });

  const sorted = [...subjectPlans].sort((a, b) => b.gap - a.gap);
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

  const weeklyPlan = days.map((day, index) => {
    const subject = sorted[index % sorted.length] || { name: 'Review', syllabus: 'General revision', hours: 2, goalScore: 0 };
    return {
      day,
      subject: subject.name,
      task: `Study ${subject.name}: ${subject.syllabus}`,
      hours: subject.hours,
      target: subject.goalScore,
    };
  });

  const averageScore = validSubjects.length
    ? Math.round(
        validSubjects.reduce((sum, subject) => sum + (Number(subject.pastScore) || 0), 0) / validSubjects.length
      )
    : 0;

  return {
    subjectPlans,
    weeklyPlan,
    summary: {
      name: profile.name || '',
      degree: profile.degree || '',
      pastCgpa: Number(profile.pastCgpa) || 0,
      goalCgpa: Number(profile.goalCgpa) || 0,
      averageScore,
    },
  };
};

router.post('/', auth, async (req, res) => {
  const { name, degree, pastCgpa, goalCgpa, subjects } = req.body;

  try {
    const user = await User.findById(req.user.id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.profile = {
      name,
      degree,
      pastCgpa: Number(pastCgpa) || 0,
      goalCgpa: Number(goalCgpa) || 0,
      subjects: Array.isArray(subjects)
        ? subjects.map((subject) => ({
            name: subject.name,
            syllabus: subject.syllabus,
            pastScore: Number(subject.pastScore) || 0,
            goalScore: Number(subject.goalScore) || 0,
          }))
        : [],
    };

    await user.save();
    res.json(user.profile);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to save profile' });
  }
});

router.get('/', auth, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('profile');
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(user.profile || {});
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to fetch profile' });
  }
});

router.post('/plan', auth, async (req, res) => {
  const profile = req.body.profile || req.body;

  try {
    const result = buildStudyPlan(profile);
    res.json(result);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Unable to generate plan' });
  }
});

module.exports = router;
