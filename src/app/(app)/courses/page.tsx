import { CourseList } from '@/components/courses/CourseList';

export default function CoursesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-headline font-bold tracking-tight text-primary">Course Management</h1>
        <p className="text-muted-foreground">Define and manage courses, curriculum, and instructors.</p>
      </div>
      <CourseList />
    </div>
  );
}
