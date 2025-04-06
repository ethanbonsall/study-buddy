# StudyHub
> Developed by [Team 23](Arty,Ethan,Harrison,Daniel) for COMP 426: Modern Web Programming at UNC-Chapel Hill.
![TypeScript](https://img.shields.io/badge/-TypeScript-05122A?style=flat&logo=typescript)
![Next.js](https://img.shields.io/badge/-Next.js-05122A?style=flat&logo=nextdotjs)
![Shadcn/ui](https://img.shields.io/badge/-Shadcn_UI-05122A?style=flat&logo=shadcnui)
![Tailwind](https://img.shields.io/badge/-Tailwind-05122A?style=flat&logo=tailwindcss)
![Supabase](https://img.shields.io/badge/-Supabase-05122A?style=flat&logo=supabase)

*Add some screenshots or graphics here that show your app being used!*

StudyHub is a collaborative platform designed to help students connect, study together, and share resources. Our app creates dedicated spaces for course-specific study groups, real-time collaboration tools, and scheduling features to make studying with peers more effective and accessible.

## Features

### 1. Study Group Creation and Management
**Description**  
Create and join servers based on topics, goals, and classes. Each server contains customizable channels for different types of discussions and collaboration.

**User**  
All users of the app would use this feature.

**Purpose**  
Provide an area for people to communicate in real time about educational needs.

**Technical**  
Built on existing server structure with added search functionality using query filters and Supabase backend integration.

### 2. Collaborative Study Tools
**Description**  
Access different channel types including real-time shared notes (similar to Google Docs) and interactive flashcards that can be flipped, cycled through, and edited collaboratively.

**User**  
Classmates who need to study and learn together.

**Purpose**  
Provide a space for classmates to share educational resources efficiently.

**Technical**  
Multiple channel types with customized interfaces including text areas for document collaboration and card components with flip and navigation functionality.

### 3. Virtual Study Rooms
**Description**  
Join dedicated study channels that show who's currently studying and offer voice chat capabilities.

**User**  
Students who want to study with others remotely.

**Purpose**  
Create distraction-free spaces where everyone can focus on studying together.

**Technical**  
WebRTC integration with Supabase realtime for voice communication capabilities.

### 4. Study Session Scheduler
**Description**  
View and share availability on a shared calendar, invite classmates to study sessions, and coordinate meeting times.

**User**  
Students with busy schedules who need to plan specific study times.

**Purpose**  
Facilitate coordination for group study sessions.

**Technical**  
Custom calendar interface with time selection sliders, toast notifications for invites, and profile pages displaying user availability.

### 5. Professor and Class Information
**Description**  
Access dedicated pages for classes with professor reviews and course descriptions.

**User**  
Students researching professors and courses.

**Purpose**  
Help students make informed decisions about classes and instructors.

**Technical**  
Custom channel type with rating system integration, either pulling from Rate My Professor or implementing an internal 5-star rating system stored in Supabase.

## Database Schema

![Database Schema](path-to-your-database-schema-image.png)

*Add description of your database schema here*

## High-Fidelity Prototype

### Study Channels
![Study Channels Prototype](path-to-study-channels-prototype.png)
- Enhanced version of existing channel structure with updated theme/colors
- Improved navigation and user experience

### Shared Note Feature
![Shared Notes Prototype](path-to-shared-notes-prototype.png)
- Google Docs-style layout with large collaborative text area
- Active user sidebar showing who's currently editing
- Note title and course information display

### Scheduling Tool
![Scheduling Tool Prototype](path-to-scheduling-tool-prototype.png)
- Card-based interface for study session representation
- Details including participants, title, time, and topic
- RSVP functionality with "I'm going" button

## Technology Stack
- TypeScript for type-safe code
- Next.js for React framework
- Shadcn/UI for component design
- Tailwind CSS for styling
- Supabase for backend and real-time functionality

## Color Palette
![Color Palette](path-to-color-palette.png)
*Description of your color choices and design system*
