# Database design (MongoDB + Mongoose)

| Model | Key fields | Indexes / relations |
|---|---|---|
| User | name, email (unique), password (bcrypt, select:false), role user/admin, isActive, onboardingCompleted, careerTarget, userType, tokenVersion, reset token (hashed) | email unique, role |
| UserProfile | user (1:1), contact, education[] (Education), experience[] (Experience), technical/soft skills, interests, industries, positions, locations, workPreference, links | user unique |
| Education / Experience / Skills | reusable sub-schemas (`models/subSchemas.js`) | embedded |
| Resume | user, title, template, style, sectionOrder, hiddenSections, personal, all CV sections, version, versions[] snapshots | user+updatedAt |
| ResumeTemplate | key, name, layout, default colour/font | key unique |
| CareerPath | key, title, interests, workStyles, requiredSkills, niceToHave, softSkills, relatedDegrees, roadmapKey | key unique |
| CareerGoal | user, title, careerKey, primary | user |
| CareerRoadmap | key, title, stages[{topics[{resources, exercises, prerequisites}], projects, assessment}], completionCriteria | key unique |
| RoadmapProgress | user, roadmapKey, items[{status, deadline}], milestones[], weeklyGoals[], customResources; virtual progress | user |
| LearningPath / LearningResource / LearningProgress | lessons, quiz; resources by skill; user completed lessons | key unique, skill, user |
| SkillAssessment | user, kind career/quiz, answers, score, result | user |
| InterviewQuestion | type, category, difficulty, question, answer, explanation, example, followUps, concepts | type, category, difficulty, text |
| InterviewSession | user, role, category, responses[{question ref, answer, scores, feedback}], report | user |
| Bookmark | user, kind, ref | (user, kind, ref) unique |
| CodingChallenge / CodingAttempt | slug, kind, tests, options, answer, hints, solution / user, challenge ref, passed, solved, score | slug unique, user |
| JobListing | title, company, location, workMode, jobType, experienceLevel, salary, skills, deadline, applyUrl, source, verification (verified/user-submitted/demo), visibility, postedBy, reports | workMode, jobType, level, industry, verification, text |
| SavedJob | user, job ref | (user, job) unique |
| JobApplication | user, company, jobTitle, stage (8), dates, contact, resume ref, job ref, history[] | user, stage |
| Portfolio / PortfolioProject | slug (unique), template, isPublic, content / projects with images | user unique, slug unique |
| CoverLetter, EmailTemplate | user letters; templates with {{placeholders}} | user, key unique |
| Notification | user, type, message, link, dedupeKey, read | (user, dedupeKey) |
| UserPreferences | notification switches, reminder days, dashboard widgets | user unique |
| AtsReport | user, overall, categories, matched, missing, recommendations, methodology | user |

All schemas use `timestamps`. List endpoints support `page`, `limit`, search (`q`, escaped regex) and filters.
