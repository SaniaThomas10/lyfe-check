
# LYFE CHECK

LYFE CHECK is a wellness and productivity web application originally developed as a Computer Science thesis project at New College of Florida. This version was developed for the Front-End Web Design and Development final project.

## About the Project

LYFE CHECK provides users with a centralized space to manage daily responsibilities, track their moods, reflect through journaling, organize their schedules, and monitor their personal progress.

## Problem Statement

Students and individuals often struggle to balance daily responsibilities, personal wellness, and productivity. Managing tasks, tracking emotions, and maintaining healthy habits across multiple applications can make it difficult to stay organized and recognize personal progress.

LYFE CHECK addresses this problem by bringing productivity and personal wellness tools together in one accessible application.

## Target User Persona

The primary target users are college students and individuals who want to improve their organization, productivity, emotional awareness, and daily routines.

The application is designed for users who:

- Struggle to balance academic and personal responsibilities.
- Want to develop consistent daily routines.
- Need a centralized place to organize tasks and events.
- Want to track their moods and reflect on their experiences.
- Prefer a simple and visually engaging user interface.

## Features

### Home Dashboard

- Daily task management
- Mini calendar
- Quick journal
- Daily mood tracking
- Centralized access to wellness and productivity tools

### To-Do List

- Create, complete, and delete tasks
- Assign tasks to categories
- Create custom categories
- Track task completion
- View category-based progress statistics

### Calendar

- Monthly and weekly calendar views
- Create, edit, and delete events
- Assign dates and times to events
- Navigate between months and weeks

### Journal

- Create and save personal journal entries
- Associate moods with journal entries
- Generate randomized journal prompts
- Search previous journal entries
- Filter entries by date and mood
- Mark entries as favorites
- Delete journal entries

### Profile and Analytics

- Task completion statistics
- Mood history and trends
- Journal activity
- Calendar activity
- Personal progress summaries

## Technologies

- React
- TypeScript
- Vite
- HTML / JSX
- CSS
- React Router
- Browser Local Storage
- Fetch API
- Git and GitHub
- Vercel

## Component Architecture

LYFE CHECK uses reusable React components to organize the application and separate functionality.

The application includes eight original components:

- Navbar
- DailyTasks
- TaskList
- CategoryStats
- MiniCalender
- MoodTracker
- QuickJournal
- JournalPrompt

The DailyTasks component manages shared task state and passes data and functions through props to the TaskList and CategoryStats components. This allows task completion and category statistics to update dynamically when tasks are added, completed, or deleted.

The Calendar page uses React state and conditional rendering to switch between monthly and weekly calendar views.

## Data Source

The Journal Inspiration feature uses a real dataset of mental health journal prompts provided by Sintera.

Source:
[https://getsintera.com/resources/prompts/mental-health-journal-prompts](https://writingtherapyguy.com/prompts)

The original CSV dataset was converted into JSON using Python.

Dataset files:

- public/data/evidence-en.csv
- public/data/evidence-en.json

The original CSV is retained as a reference file, while the JSON file is used by the application.

The JournalPrompt component retrieves the JSON dataset using the Fetch API and extracts writing prompts from the step_1_write field.

The component includes:

- Loading state
- Error state
- Empty-result state
- Retry functionality
- Random prompt selection
- Dataset source attribution

## User Interface and Design

LYFE CHECK uses a dark-themed interface with purple and pink accents to create a consistent visual identity throughout the application.

CSS Grid and Flexbox are used to organize components, maintain consistent spacing, and support responsive layouts.

The Journal page prioritizes the writing experience by allocating approximately 65% of the available layout to Journal Inspiration and Quick Journal, while Journal History occupies approximately 35%.

On smaller screens, the layout switches to a single column to maintain readability and accessibility.

## Data Persistence

LYFE CHECK uses browser Local Storage to save user information, including:

- Tasks
- Custom task categories
- Calendar events
- Daily moods
- Journal entries
- Favorite journal entries

This allows users to retain their information after refreshing or closing the application.

Data is stored locally in the user's browser rather than in an external database.

## User Testing

User testing results will be documented here after testing the application with two individuals outside the development process.

### Tester 1

- Tasks performed: Trial Run
- Difficulties encountered: Application wasn't completely finished and was missing parts
- Feedback: Noticed the missing dataset
- Improvements made: Dataset was added 

### Tester 2

- Tasks performed:
- Difficulties encountered:
- Feedback:
- Improvements made:

## Running the Application

1. Clone the repository:

   git clone https://github.com/SaniaThomas10/Final-Project-LYFECHECK.git

2. Navigate to the project directory:

   cd Final-Project-LYFECHECK

3. Install dependencies:

   npm install

4. Start the development server:

   npm run dev

5. Open the localhost URL displayed in the terminal.

## Production Build

To create a production build:

    npm run build

To preview the production build locally:

    npm run preview

## Deployment

The application is configured for deployment through Vercel.

GitHub Repository:
https://github.com/SaniaThomas10/Final-Project-LYFECHECK

Live Application:
https://final-project-lyfecheck.vercel.app
## Future Development

Future development of the original LYFE CHECK thesis project may include:

- User authentication
- Cloud database integration
- AI-powered wellness assistant
- Personalized wellness recommendations
- Reminders and notifications
- Advanced progress analytics
- Cross-device synchronization

These features are outside the scope of the current front-end final project.

## Developer

Sania Thomas

New College of Florida

Computer Science

Front-End Web Design and Development

## Project Status

The core front-end features have been implemented. Final user testing, documentation, and deployment verification are part of the final submission process.

# LYFE CHECK

A full-stack wellness and productivity web application.

Computer Science Thesis | New College of Florida

Developed by Sania Thomas

---

## About the Project

LYFE CHECK is a wellness and productivity web application
designed to help users manage their daily responsibilities,
track their moods, reflect through journaling, organize
their schedules, and monitor their personal progress.

The application was originally developed as part of a
Computer Science thesis and was also used as a Front-End
Web Design and Development final project.

LYFE CHECK is now being expanded into a full-stack
application with cloud database integration, secure user
authentication, advanced analytics, and future artificial
intelligence functionality.

## Problem Statement

Students and individuals often struggle to balance daily
responsibilities, personal wellness, and productivity.

Managing tasks, tracking emotions, maintaining healthy
habits, and organizing schedules across multiple
applications can make it difficult to stay consistent
and recognize personal progress.

LYFE CHECK addresses this problem by combining wellness
and productivity tools into one centralized application.

## Target Users

LYFE CHECK is designed for college students and individuals
who want to improve their organization, productivity,
emotional awareness, and daily routines.

## Application Features

### Home Dashboard

- Daily task management
- Mini calendar
- Quick journal
- Daily mood tracking
- Centralized wellness and productivity tools

### To-Do List

- Create daily tasks
- Complete and delete tasks
- Assign tasks to categories
- Create custom task categories
- Track task completion
- View category-based progress statistics

### Calendar

- Monthly calendar view
- Weekly calendar view
- Create calendar events
- Edit calendar events
- Delete calendar events
- Assign dates and times to events

### Journal

- Create personal journal entries
- Associate moods with journal entries
- View journal history
- Search previous journal entries
- Filter entries by date
- Filter entries by mood
- Mark entries as favorites
- Delete journal entries

### Mood Tracking

- Record daily moods
- Update daily mood selections
- Track mood history
- Monitor emotional patterns

### Profile and Analytics

- Task completion statistics
- Mood history and trends
- Journal activity
- Calendar activity
- Personal progress summaries

### Authentication

- Supabase authentication integration
- User registration and login interface
- Protected application routes
- Session management
- Password recovery interface

Authentication functionality is undergoing
end-to-end testing.

## Technology Stack

### Frontend

- React
- TypeScript
- Vite
- HTML / JSX
- CSS
- React Router

### Backend

- Node.js
- TypeScript
- Express
- CORS
- dotenv

The custom backend is currently under development.

### Database and Authentication

- Supabase
- PostgreSQL
- Supabase Authentication
- Row Level Security
- SQL migrations
- Database indexing

### Development Tools

- Visual Studio Code
- Git
- GitHub
- npm
- Figma

### Deployment

- Vercel
- Supabase Cloud

## Application Architecture

LYFE CHECK is being developed using a full-stack
architecture that separates the frontend, backend,
authentication service, and database.

The React frontend provides the user interface.

The Node.js and Express backend will handle custom
application logic, API requests, analytics, and future
AI integrations.

Supabase provides authentication and a PostgreSQL
database for persistent user data.

## Database Architecture

The current Supabase database contains the following
application tables:

- daily_tasks
- mood_entries
- journal_entries

Each table contains a user_id foreign key associated
with Supabase Authentication.

Row Level Security policies are enabled to restrict
users to their own application records.

Database indexes support efficient user-specific
data retrieval.

## Database Security

LYFE CHECK prioritizes the privacy and security of
personal wellness information.

Current database security measures include:

- Authenticated user access
- Row Level Security
- User-specific record ownership
- Restricted privileged function permissions
- Optimized authentication policies
- Database foreign key relationships

Application-level security testing and additional
authentication improvements are ongoing.

## Data Persistence

The original frontend implementation uses browser
Local Storage for tasks, moods, calendar events,
journal entries, and application statistics.

The thesis implementation is transitioning these
features to Supabase PostgreSQL for persistent,
authenticated, user-specific cloud storage.

This migration will support cross-device access
and improved data isolation.

## User Interface and Design

LYFE CHECK uses a dark-themed interface with purple
and pink accents to maintain a consistent visual
identity throughout the application.

CSS Grid and Flexbox are used to organize components,
maintain consistent spacing, and support responsive
layouts.

The application is designed to provide an accessible
and visually engaging user experience.

## Artificial Intelligence Integration

Future development will introduce an AI-powered
assistant directly into LYFE CHECK.

Potential AI functionality includes:

- Personalized journal prompts
- Daily wellness check-ins
- Goal-setting assistance
- Habit tracking insights
- Productivity recommendations
- Mood pattern analysis
- Weekly progress summaries
- Personalized reflection questions

The static journal prompt dataset used in the original
course-project version has been removed.

Future journal inspiration functionality will be
developed through AI integration rather than a
predefined dataset.

AI functionality is not currently implemented.

## Development Roadmap

### Phase 0: Project Recovery

- [x] Recover existing project files
- [x] Connect GitHub repository
- [x] Configure Node.js development environment
- [x] Launch React frontend
- [x] Connect Supabase project

### Phase 1: Database Security and Optimization

- [x] Inspect database architecture
- [x] Review Row Level Security policies
- [x] Restrict privileged function permissions
- [x] Optimize existing security policies
- [x] Create database indexes
- [x] Verify approved database changes
- [ ] Review leaked password protection
- [ ] Complete database baseline documentation

### Phase 2: Application Integration

- [x] Inspect existing frontend source code
- [x] Inspect existing backend source code
- [x] Compare frontend and database structures
- [ ] Remove static journal prompt dataset
- [ ] Configure Express API server
- [ ] Connect backend to Supabase
- [ ] Verify user authentication
- [ ] Integrate mood tracking
- [ ] Integrate daily tasks
- [ ] Integrate journaling
- [ ] Integrate profile analytics
- [ ] Test persistent data storage
- [ ] Test user data isolation

### Phase 3: Database Expansion

- [ ] Habit tracking
- [ ] Calendar event persistence
- [ ] Custom task categories
- [ ] User profile customization
- [ ] User preferences

### Phase 4: Advanced Functionality

- [ ] Advanced wellness analytics
- [ ] Habit and mood correlations
- [ ] AI chatbot integration
- [ ] Personalized wellness insights
- [ ] Reminders and notifications

### Phase 5: Evaluation and Documentation

- [ ] Functional testing
- [ ] Security testing
- [ ] Usability testing
- [ ] Performance evaluation
- [ ] Technical documentation
- [ ] Thesis writing
- [ ] Final presentation

## Running the Frontend

Clone the repository:

    git clone https://github.com/SaniaThomas10/lyfe-check.git

Navigate to the project:

    cd lyfe-check

Install dependencies:

    npm ci

Create a .env.local file in the root directory
with the following variables:

    VITE_SUPABASE_URL=your_supabase_project_url
    VITE_SUPABASE_PUBLISHABLE_KEY=your_publishable_key

Start the development server:

    npm run dev

Open the localhost URL displayed in the terminal.

## Production Build

Create a production build:

    npm run build

Preview the production build:

    npm run preview

## Repository

https://github.com/SaniaThomas10/lyfe-check

## Developer

Sania Thomas

New College of Florida

Computer Science

## Project Status

LYFE CHECK is currently under active development
as a Computer Science thesis project.

The core frontend has been implemented, and the
application is undergoing full-stack integration,
database expansion, security improvements, and
future artificial intelligence development.
