const mongoose = require('mongoose');
const { randomUUID } = require("node:crypto");

const courseSchema = new mongoose.Schema(
  {
    uuid: {
      type: String,
      required: true,
      unique: true,
      immutable: true,
      default: () => randomUUID(),
    },

    title: {
      type: String,
      required: true,
    },

    description: {
      type: String,
      required: true,
    },

    instructor: {
      type: String,
      required: true,
    },

    duration: {
      type: Number,
      required: true,
    },

    price: {
      type: Number,
      required: true,
    },

    subtitle: { type: String, default: '' },
    category: { type: String, default: 'Development' },
    level: { type: String, default: 'Beginner' },
    rating: { type: Number, default: 4.8 },
    reviews: { type: Number, default: 0 },
    students: { type: Number, default: 0 },
    lessonCount: { type: Number, default: 0 },
    durationLabel: { type: String, default: '' },
    gradient: { type: String, default: '' },
    icon: { type: String, default: 'code' },
    tags: { type: Array, default: [] },
    status: { type: String, enum: ['published', 'draft', 'pending', 'archived'], default: 'published' },
    instructorData: { type: mongoose.Schema.Types.Mixed, default: null },
    whatYouLearn: { type: Array, default: [] },
    requirements: { type: Array, default: [] },
    bestseller: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

const Course = mongoose.model('Course', courseSchema);

module.exports = Course;