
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
