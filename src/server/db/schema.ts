import { relations } from "drizzle-orm";
import {
	boolean,
	index,
	pgTable,
	pgTableCreator,
	text,
	timestamp,
	uuid,
} from "drizzle-orm/pg-core";

export const createTable = pgTableCreator((name) => `pg-drizzle_${name}`);

export const posts = createTable(
	"post",
	(d) => ({
		id: d.integer().primaryKey().generatedByDefaultAsIdentity(),
		name: d.varchar({ length: 256 }),
		createdById: d
			.varchar({ length: 255 })
			.notNull()
			.references(() => user.id),
		createdAt: d
			.timestamp({ withTimezone: true })
			.$defaultFn(() => new Date())
			.notNull(),
		updatedAt: d.timestamp({ withTimezone: true }).$onUpdate(() => new Date()),
	}),
	(t) => [
		index("created_by_idx").on(t.createdById),
		index("name_idx").on(t.name),
	],
);

// src/server/db/schema.ts
import { integer, pgEnum } from "drizzle-orm/pg-core";

// ─── Enums ────────────────────────────────────────────────────────────────────

export const userRoleEnum = pgEnum("user_role", [
	"student",
	"teacher",
	"admin",
]);
export const courseStatusEnum = pgEnum("course_status", [
	"draft",
	"pending_approval",
	"published",
	"archived",
]);
export const difficultyEnum = pgEnum("difficulty", [
	"beginner",
	"intermediate",
	"advanced",
]);
export const materialTypeEnum = pgEnum("material_type", [
	"pdf",
	"video",
	"image",
	"link",
	"note",
]);
export const assignmentStatusEnum = pgEnum("assignment_status", [
	"draft",
	"published",
	"closed",
]);
export const submissionStatusEnum = pgEnum("submission_status", [
	"submitted",
	"graded",
	"returned",
	"late",
]);
export const quizStatusEnum = pgEnum("quiz_status", [
	"draft",
	"published",
	"closed",
]);
export const questionTypeEnum = pgEnum("question_type", [
	"mcq",
	"true_false",
	"short_answer",
]);
export const enrollStatusEnum = pgEnum("enroll_status", [
	"active",
	"completed",
	"dropped",
]);
export const notifTypeEnum = pgEnum("notif_type", [
	"new_assignment",
	"new_quiz",
	"announcement",
	"grade_posted",
	"forum_reply",
	"enrollment",
	"course_approved",
	"deadline_reminder",
]);

// ─── BetterAuth tables ────────────────────────────────────────────────────────

export const user = pgTable("user", {
	id: text("id").primaryKey(),
	name: text("name").notNull(),
	email: text("email").notNull().unique(),
	emailVerified: boolean("email_verified").notNull(),
	image: text("image"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
	// Extended
	role: userRoleEnum("role").default("student").notNull(),
	bio: text("bio"),
	phone: text("phone"),
	isActive: boolean("is_active").default(true).notNull(),
	// Notification prefs
	notifEmail: boolean("notif_email").default(true).notNull(),
	notifInApp: boolean("notif_in_app").default(true).notNull(),
});

export const session = pgTable("session", {
	id: text("id").primaryKey(),
	expiresAt: timestamp("expires_at").notNull(),
	token: text("token").notNull().unique(),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
	ipAddress: text("ip_address"),
	userAgent: text("user_agent"),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
});

export const account = pgTable("account", {
	id: text("id").primaryKey(),
	accountId: text("account_id").notNull(),
	providerId: text("provider_id").notNull(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	idToken: text("id_token"),
	accessTokenExpiresAt: timestamp("access_token_expires_at"),
	refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
	scope: text("scope"),
	password: text("password"),
	createdAt: timestamp("created_at").notNull(),
	updatedAt: timestamp("updated_at").notNull(),
});

export const verification = pgTable("verification", {
	id: text("id").primaryKey(),
	identifier: text("identifier").notNull(),
	value: text("value").notNull(),
	expiresAt: timestamp("expires_at").notNull(),
	createdAt: timestamp("created_at"),
	updatedAt: timestamp("updated_at"),
});

// ─── Categories ───────────────────────────────────────────────────────────────

export const category = pgTable("category", {
	id: uuid("id").primaryKey().defaultRandom(),
	name: text("name").notNull().unique(),
	slug: text("slug").notNull().unique(),
	icon: text("icon"),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Courses ──────────────────────────────────────────────────────────────────

export const course = pgTable(
	"course",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		teacherId: text("teacher_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		categoryId: uuid("category_id").references(() => category.id, {
			onDelete: "set null",
		}),
		title: text("title").notNull(),
		slug: text("slug").notNull().unique(),
		description: text("description").notNull(),
		thumbnail: text("thumbnail"),
		difficulty: difficultyEnum("difficulty").default("beginner").notNull(),
		language: text("language").default("English").notNull(),
		status: courseStatusEnum("status").default("draft").notNull(),
		tags: text("tags").array().default([]).notNull(),
		isFeatured: boolean("is_featured").default(false).notNull(),
		adminNote: text("admin_note"),
		totalModules: integer("total_modules").default(0).notNull(),
		createdAt: timestamp("created_at").defaultNow().notNull(),
		updatedAt: timestamp("updated_at").defaultNow().notNull(),
	},
	(t) => [
		index("course_teacher_idx").on(t.teacherId),
		index("course_status_idx").on(t.status),
		index("course_category_idx").on(t.categoryId),
	],
);

// ─── Modules (sections within a course) ───────────────────────────────────────

export const courseModule = pgTable("course_module", {
	id: uuid("id").primaryKey().defaultRandom(),
	courseId: uuid("course_id")
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
	title: text("title").notNull(),
	description: text("description"),
	order: integer("order").notNull().default(0),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Materials ────────────────────────────────────────────────────────────────

export const material = pgTable("material", {
	id: uuid("id").primaryKey().defaultRandom(),
	moduleId: uuid("module_id")
		.notNull()
		.references(() => courseModule.id, { onDelete: "cascade" }),
	courseId: uuid("course_id")
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
	title: text("title").notNull(),
	type: materialTypeEnum("type").notNull(),
	content: text("content"), // Tiptap HTML for notes, URL for links/videos
	fileUrl: text("file_url"), // Uploadthing URL for PDF/video
	fileName: text("file_name"),
	fileSize: integer("file_size"),
	duration: integer("duration"), // seconds for videos
	order: integer("order").default(0).notNull(),
	isPreview: boolean("is_preview").default(false).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Enrollments ──────────────────────────────────────────────────────────────

export const enrollment = pgTable(
	"enrollment",
	{
		id: uuid("id").primaryKey().defaultRandom(),
		studentId: text("student_id")
			.notNull()
			.references(() => user.id, { onDelete: "cascade" }),
		courseId: uuid("course_id")
			.notNull()
			.references(() => course.id, { onDelete: "cascade" }),
		status: enrollStatusEnum("status").default("active").notNull(),
		progressPercent: integer("progress_percent").default(0).notNull(),
		completedMaterials: integer("completed_materials").default(0).notNull(),
		lastAccessedAt: timestamp("last_accessed_at"),
		completedAt: timestamp("completed_at"),
		enrolledAt: timestamp("enrolled_at").defaultNow().notNull(),
	},
	(t) => [
		index("enrollment_student_idx").on(t.studentId),
		index("enrollment_course_idx").on(t.courseId),
	],
);

// ─── Material Progress ────────────────────────────────────────────────────────

export const materialProgress = pgTable("material_progress", {
	id: uuid("id").primaryKey().defaultRandom(),
	studentId: text("student_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	materialId: uuid("material_id")
		.notNull()
		.references(() => material.id, { onDelete: "cascade" }),
	courseId: uuid("course_id")
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
	isCompleted: boolean("is_completed").default(false).notNull(),
	completedAt: timestamp("completed_at"),
});

// ─── Assignments ──────────────────────────────────────────────────────────────

export const assignment = pgTable("assignment", {
	id: uuid("id").primaryKey().defaultRandom(),
	courseId: uuid("course_id")
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
	teacherId: text("teacher_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	title: text("title").notNull(),
	description: text("description").notNull(), // Tiptap HTML
	maxMarks: integer("max_marks").default(100).notNull(),
	dueDate: timestamp("due_date"),
	status: assignmentStatusEnum("status").default("draft").notNull(),
	allowLate: boolean("allow_late").default(false).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Assignment Submissions ────────────────────────────────────────────────────

export const submission = pgTable("submission", {
	id: uuid("id").primaryKey().defaultRandom(),
	assignmentId: uuid("assignment_id")
		.notNull()
		.references(() => assignment.id, { onDelete: "cascade" }),
	studentId: text("student_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	content: text("content"), // Tiptap HTML answer
	fileUrl: text("file_url"), // Uploadthing uploaded file
	fileName: text("file_name"),
	status: submissionStatusEnum("status").default("submitted").notNull(),
	marks: integer("marks"),
	feedback: text("feedback"),
	gradedBy: text("graded_by").references(() => user.id, {
		onDelete: "set null",
	}),
	gradedAt: timestamp("graded_at"),
	submittedAt: timestamp("submitted_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Quizzes ──────────────────────────────────────────────────────────────────

export const quiz = pgTable("quiz", {
	id: uuid("id").primaryKey().defaultRandom(),
	courseId: uuid("course_id")
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
	teacherId: text("teacher_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	title: text("title").notNull(),
	description: text("description"),
	duration: integer("duration"), // minutes, null = no limit
	totalMarks: integer("total_marks").default(0).notNull(),
	passingMarks: integer("passing_marks").default(0).notNull(),
	status: quizStatusEnum("status").default("draft").notNull(),
	startTime: timestamp("start_time"),
	endTime: timestamp("end_time"),
	allowReview: boolean("allow_review").default(true).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Quiz Questions ────────────────────────────────────────────────────────────

export const quizQuestion = pgTable("quiz_question", {
	id: uuid("id").primaryKey().defaultRandom(),
	quizId: uuid("quiz_id")
		.notNull()
		.references(() => quiz.id, { onDelete: "cascade" }),
	question: text("question").notNull(),
	type: questionTypeEnum("type").notNull(),
	options: text("options").array(), // for MCQ: ["A","B","C","D"]
	correctAnswer: text("correct_answer").notNull(),
	marks: integer("marks").default(1).notNull(),
	explanation: text("explanation"),
	order: integer("order").default(0).notNull(),
});

// ─── Quiz Attempts ────────────────────────────────────────────────────────────

export const quizAttempt = pgTable("quiz_attempt", {
	id: uuid("id").primaryKey().defaultRandom(),
	quizId: uuid("quiz_id")
		.notNull()
		.references(() => quiz.id, { onDelete: "cascade" }),
	studentId: text("student_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	answers: text("answers").notNull(), // JSON: { questionId: answer }
	score: integer("score").default(0).notNull(),
	totalMarks: integer("total_marks").notNull(),
	isPassed: boolean("is_passed").default(false).notNull(),
	timeTaken: integer("time_taken"), // seconds
	startedAt: timestamp("started_at").defaultNow().notNull(),
	submittedAt: timestamp("submitted_at"),
});

// ─── Announcements ────────────────────────────────────────────────────────────

export const announcement = pgTable("announcement", {
	id: uuid("id").primaryKey().defaultRandom(),
	courseId: uuid("course_id").references(() => course.id, {
		onDelete: "cascade",
	}),
	authorId: text("author_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	title: text("title").notNull(),
	content: text("content").notNull(), // Tiptap HTML
	isPinned: boolean("is_pinned").default(false).notNull(),
	isGlobal: boolean("is_global").default(false).notNull(), // platform-wide (admin)
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Discussion Forum ─────────────────────────────────────────────────────────

export const forumPost = pgTable("forum_post", {
	id: uuid("id").primaryKey().defaultRandom(),
	courseId: uuid("course_id")
		.notNull()
		.references(() => course.id, { onDelete: "cascade" }),
	authorId: text("author_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	parentId: uuid("parent_id"), // for replies
	title: text("title"), // only for top-level posts
	content: text("content").notNull(),
	isResolved: boolean("is_resolved").default(false).notNull(),
	isPinned: boolean("is_pinned").default(false).notNull(),
	upvotes: integer("upvotes").default(0).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
	updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

// ─── Notifications ────────────────────────────────────────────────────────────

export const notification = pgTable("notification", {
	id: uuid("id").primaryKey().defaultRandom(),
	userId: text("user_id")
		.notNull()
		.references(() => user.id, { onDelete: "cascade" }),
	type: notifTypeEnum("type").notNull(),
	title: text("title").notNull(),
	body: text("body").notNull(),
	refId: text("ref_id"),
	refType: text("ref_type"),
	isRead: boolean("is_read").default(false).notNull(),
	createdAt: timestamp("created_at").defaultNow().notNull(),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const userRelations = relations(user, ({ many }) => ({
	taughtCourses: many(course),
	enrollments: many(enrollment),
	submissions: many(submission),
	quizAttempts: many(quizAttempt),
	forumPosts: many(forumPost),
	announcements: many(announcement),
	notifications: many(notification),
}));

export const categoryRelations = relations(category, ({ many }) => ({
	courses: many(course),
}));

export const courseRelations = relations(course, ({ one, many }) => ({
	teacher: one(user, { fields: [course.teacherId], references: [user.id] }),
	category: one(category, {
		fields: [course.categoryId],
		references: [category.id],
	}),
	modules: many(courseModule),
	enrollments: many(enrollment),
	assignments: many(assignment),
	quizzes: many(quiz),
	announcements: many(announcement),
	forumPosts: many(forumPost),
	materials: many(material),
}));

export const courseModuleRelations = relations(
	courseModule,
	({ one, many }) => ({
		course: one(course, {
			fields: [courseModule.courseId],
			references: [course.id],
		}),
		materials: many(material),
	}),
);

export const materialRelations = relations(material, ({ one, many }) => ({
	module: one(courseModule, {
		fields: [material.moduleId],
		references: [courseModule.id],
	}),
	course: one(course, { fields: [material.courseId], references: [course.id] }),
	progress: many(materialProgress),
}));

export const enrollmentRelations = relations(enrollment, ({ one }) => ({
	student: one(user, { fields: [enrollment.studentId], references: [user.id] }),
	course: one(course, {
		fields: [enrollment.courseId],
		references: [course.id],
	}),
}));

export const materialProgressRelations = relations(
	materialProgress,
	({ one }) => ({
		student: one(user, {
			fields: [materialProgress.studentId],
			references: [user.id],
		}),
		material: one(material, {
			fields: [materialProgress.materialId],
			references: [material.id],
		}),
		course: one(course, {
			fields: [materialProgress.courseId],
			references: [course.id],
		}),
	}),
);

export const assignmentRelations = relations(assignment, ({ one, many }) => ({
	course: one(course, {
		fields: [assignment.courseId],
		references: [course.id],
	}),
	teacher: one(user, { fields: [assignment.teacherId], references: [user.id] }),
	submissions: many(submission),
}));

export const submissionRelations = relations(submission, ({ one }) => ({
	assignment: one(assignment, {
		fields: [submission.assignmentId],
		references: [assignment.id],
	}),
	student: one(user, { fields: [submission.studentId], references: [user.id] }),
	grader: one(user, { fields: [submission.gradedBy], references: [user.id] }),
}));

export const quizRelations = relations(quiz, ({ one, many }) => ({
	course: one(course, { fields: [quiz.courseId], references: [course.id] }),
	teacher: one(user, { fields: [quiz.teacherId], references: [user.id] }),
	questions: many(quizQuestion),
	attempts: many(quizAttempt),
}));

export const quizQuestionRelations = relations(quizQuestion, ({ one }) => ({
	quiz: one(quiz, { fields: [quizQuestion.quizId], references: [quiz.id] }),
}));

export const quizAttemptRelations = relations(quizAttempt, ({ one }) => ({
	quiz: one(quiz, { fields: [quizAttempt.quizId], references: [quiz.id] }),
	student: one(user, {
		fields: [quizAttempt.studentId],
		references: [user.id],
	}),
}));

export const announcementRelations = relations(announcement, ({ one }) => ({
	course: one(course, {
		fields: [announcement.courseId],
		references: [course.id],
	}),
	author: one(user, { fields: [announcement.authorId], references: [user.id] }),
}));

export const forumPostRelations = relations(forumPost, ({ one, many }) => ({
	course: one(course, {
		fields: [forumPost.courseId],
		references: [course.id],
	}),
	author: one(user, { fields: [forumPost.authorId], references: [user.id] }),
	parent: one(forumPost, {
		fields: [forumPost.parentId],
		references: [forumPost.id],
		relationName: "replies",
	}),
	replies: many(forumPost, { relationName: "replies" }),
}));

export const notificationRelations = relations(notification, ({ one }) => ({
	user: one(user, { fields: [notification.userId], references: [user.id] }),
}));

export const accountRelations = relations(account, ({ one }) => ({
	user: one(user, { fields: [account.userId], references: [user.id] }),
}));

export const sessionRelations = relations(session, ({ one }) => ({
	user: one(user, { fields: [session.userId], references: [user.id] }),
}));
