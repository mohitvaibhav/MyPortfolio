// Field definitions drive labelled CMS forms and server-side validation.
export const fieldGroups = {
  profile:
    "title|Full name,role|Professional title,summary|Introduction,institution|Institution,location|Location,interests|Career interests,availability|Availability status,photo|Profile photograph,email|Public email,github|GitHub profile,linkedin|LinkedIn profile,links|Additional links,theme|Accent colour,sample|Show sample disclosure",
  projects:
    "title|Project name,category|Discipline,summary|Short description,body|Detailed description,problem|Problem statement,solution|Proposed solution,stack|Technology stack,features|Features,architecture|System architecture,contributions|Individual contributions,status|Project status,date|Completion date,team|Team,thumb|Thumbnail,cover|Cover image,gallery|Screenshots,video|Demonstration video,videoUrl|External video URL,document|PDF documentation,github|GitHub repository,url|Live deployment,featured|Featured project",
  about:
    "title|Heading,summary|Introduction,body|Background,interests|Personal interests,aspirations|Career aspirations,photo|Photograph",
  education:
    "title|Institution,role|Degree,category|Specialization,start|Start date,end|End date,grade|CGPA or grade,body|Coursework,achievements|Academic achievements,photo|Institution logo,document|Supporting document,documents|Additional documents",
  skills: "title|Skill category,stack|Skills,summary|Description",
  experience:
    "title|Organization,role|Position,category|Experience type,start|Start date,end|End date,summary|Overview,body|Responsibilities,achievements|Achievements,photo|Organization logo,document|Supporting document,documents|Additional documents",
  leadership:
    "title|Activity,role|Role,start|Start date,end|End date,summary|Overview,body|Contributions,photo|Photograph,document|Supporting document,documents|Additional documents",
  achievements:
    "title|Award,organization|Issuing organization,date|Date,summary|Description,photo|Award photograph,document|Supporting document,url|Verification link",
  certifications:
    "title|Certificate,organization|Issuer,date|Issue date,summary|Description,document|Credential PDF,photo|Certificate image,url|Verification link",
  research:
    "title|Research title,category|Research type,date|Date,summary|Abstract,body|Research notes,document|Paper PDF,url|Publication link",
  timeline: "title|Milestone,date|Date,summary|Description",
  resume:
    "title|Version name,date|Updated on,summary|Description,document|Résumé PDF",
  contact: "title|Form heading,summary|Introduction",
  custom:
    "title|Title,category|Category,date|Date,summary|Summary,body|Details,photo|Image,document|Document,url|External link",
};
export const fieldsFor = (kind) =>
  (fieldGroups[kind] || fieldGroups.custom).split(",").map((s) => s.split("|"));
export const mediaFields = [
  "photo",
  "thumb",
  "cover",
  "gallery",
  "video",
  "document",
  "documents",
];
export const multiFields = [
  "gallery",
  "documents",
  "stack",
  "features",
  "links",
  "interests",
];
export const urlFields = ["url", "github", "linkedin", "videoUrl"];
export const longFields = [
  "body",
  "summary",
  "problem",
  "solution",
  "architecture",
  "contributions",
  "achievements",
  "aspirations",
];
export const sampleArt = [
  "/art/profile.webp",
  "/art/signal.webp",
  "/art/atlas.webp",
  "/art/prism.webp",
];
