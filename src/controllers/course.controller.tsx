import { Request, Response } from "express";

const Course = require("../models/course");

const createCourse = async (req: Request, res: Response) => {
  try {
    if (!req.body.title || !req.body.description || !req.body.instructor || !req.body.duration || !req.body.price) {
      return res.status(400).json({ message: "All fields are required" });
    }
    const course = new Course({
      title: req.body.title,
      description: req.body.description,
      instructor: req.body.instructor,
      duration: req.body.duration,
      price: req.body.price,
    });
    await course.save();
    res.status(201).json(course);
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unknown error occurred";
    res.status(400).json({ message });
  }
};

const getAllCourses = async (req: Request, res: Response) => {
  try {
    const courses = await Course.find();
    res.status(200).json(courses);
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unknown error occurred";
    res.status(500).json({ message });
  }
};

const getCourse = async (req: Request, res: Response) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.status(200).json(course);
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unknown error occurred";
    res.status(500).json({ message });
  }
};

const updateCourse = async (req: Request, res: Response) => {
  try {
    const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.status(200).json(course);
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unknown error occurred";
    res.status(400).json({ message });
  }
};

const deleteCourse = async (req: Request, res: Response) => {
  try {
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) {
      return res.status(404).json({ message: 'Course not found' });
    }
    res.status(200).json({ message: 'Course deleted successfully' });
  } catch (error) {
    const message = error instanceof Error ? error.message : "An unknown error occurred";
    res.status(500).json({ message });
  }
};

module.exports = { createCourse, getAllCourses, getCourse, updateCourse, deleteCourse };