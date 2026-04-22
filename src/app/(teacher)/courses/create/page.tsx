import { CreateCourseForm } from "@/components/ui/create-course-form";
export default function CreateCoursePage() {
  return (
    <div className="flex-1 overflow-y-auto">
      <div className="border-b border-gray-100 bg-white px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Create New Course</h1>
        <p className="text-sm text-gray-400 mt-0.5">Fill in the details to create your course</p>
      </div>
      <div className="px-8 py-6 max-w-3xl">
        <CreateCourseForm />
      </div>
    </div>
  );
}

