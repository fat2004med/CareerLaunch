const { z } = require('zod');
const str = (max = 500) => z.string().trim().max(max);
const optStr = (max = 500) => str(max).optional().or(z.literal(''));
const strArr = (n = 50, max = 100) => z.array(str(max)).max(n).optional();
const dateOpt = z.preprocess((v) => (v === '' || v === null || v === undefined ? null : v), z.coerce.date().nullable()).optional();
const password = z.string().min(8, 'Password must be at least 8 characters').max(128).regex(/[A-Za-z]/, 'Password must contain a letter').regex(/\d/, 'Password must contain a number');

module.exports = {
  register: z.object({ name: str(100).min(2), email: z.string().trim().toLowerCase().email().max(200), password }),
  login: z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(128) }),
  forgot: z.object({ email: z.string().trim().toLowerCase().email() }),
  reset: z.object({ token: z.string().min(20).max(200), password }),
  changePassword: z.object({ currentPassword: z.string().min(1), newPassword: password }),
  account: z.object({ name: str(100).min(2).optional(), careerTarget: optStr(120), userType: z.enum(['student', 'graduate', 'experienced', 'intern', 'entry', 'changer', 'freelancer', 'advancement', '']).optional() }),
  profile: z.object({
    phone: optStr(40), location: optStr(120), headline: optStr(160), bio: optStr(2000), degree: optStr(120), university: optStr(160), graduationYear: optStr(10),
    employmentStatus: optStr(60), yearsExperience: z.coerce.number().min(0).max(60).optional(),
    education: z.array(z.object({ degree: optStr(120), field: optStr(120), institution: optStr(160), location: optStr(120), startYear: optStr(10), endYear: optStr(10), grade: optStr(40), description: optStr(1000) })).max(20).optional(),
    experience: z.array(z.object({ title: optStr(120), company: optStr(160), location: optStr(120), type: optStr(40), startDate: optStr(30), endDate: optStr(30), current: z.boolean().optional(), bullets: strArr(15, 400) })).max(30).optional(),
    technicalSkills: strArr(80), softSkills: strArr(40), careerInterests: strArr(30), preferredIndustries: strArr(30), desiredPositions: strArr(20), preferredLocations: strArr(20),
    workPreference: z.enum(['remote', 'onsite', 'hybrid', 'any', '']).optional(),
    links: z.object({ linkedin: optStr(300), github: optStr(300), portfolio: optStr(300), other: optStr(300) }).partial().optional(),
  }).partial(),
  application: z.object({
    company: str(150).min(1), jobTitle: str(150).min(1), location: optStr(150), salary: optStr(80), applicationDate: dateOpt, link: optStr(500),
    contact: z.object({ name: optStr(120), email: optStr(200), phone: optStr(40) }).partial().optional(), notes: optStr(5000),
    interviewDate: dateOpt, followUpDate: dateOpt, resume: z.string().regex(/^[a-f0-9]{24}$/).optional().nullable().or(z.literal('')), resumeTitle: optStr(150),
    job: z.string().regex(/^[a-f0-9]{24}$/).optional().nullable(), stage: z.enum(['Saved', 'Applied', 'Assessment', 'Interview Scheduled', 'Interview Completed', 'Offer Received', 'Rejected', 'Withdrawn']).optional(),
  }),
  job: z.object({
    title: str(150).min(2), company: str(150).min(1), location: optStr(150), workMode: z.enum(['remote', 'onsite', 'hybrid']).optional(), jobType: z.enum(['Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance']).optional(),
    experienceLevel: z.enum(['Internship', 'Fresh Graduate', 'Entry Level', 'Mid Level', 'Senior']).optional(), minExperience: z.coerce.number().min(0).max(40).optional(), industry: optStr(80),
    salaryMin: z.coerce.number().min(0).optional().nullable(), salaryMax: z.coerce.number().min(0).optional().nullable(), currency: optStr(8), description: optStr(15000), requirements: strArr(40, 400), skills: strArr(40), education: optStr(200),
    deadline: dateOpt, applyUrl: z.string().trim().url().max(500).optional().or(z.literal('')), source: optStr(200),
  }),
};
