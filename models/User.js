const mongoose = require('mongoose');

const subjectSchema = new mongoose.Schema({
  name: String,
  syllabus: String,
  pastScore: Number,
  goalScore: Number,
});

const profileSchema = new mongoose.Schema({
  name: String,
  degree: String,
  pastCgpa: Number,
  goalCgpa: Number,
  subjects: [subjectSchema],
});

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: true,
    },
    profile: profileSchema,
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('User', userSchema);
