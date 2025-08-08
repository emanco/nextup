# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

NextUp is a lightweight, client-side daily stand-up web application that runs entirely in the browser with no backend dependencies. It's designed to facilitate daily stand-up meetings with features like random speaker selection, customizable timers, and team management.

## Architecture

- **Frontend Framework**: React (latest stable version)
- **Data Persistence**: localStorage only (client-side storage)
- **Deployment Targets**: Both standalone web app and browser extension
- **Design Philosophy**: Mobile-first, narrow sidebar optimized

## Key Architecture Patterns

- **Component Structure**: Feature-based organization with reusable components
  - `src/components/` - Reusable UI components
  - `src/features/` - Feature-specific modules (team-management, standup-session, daily-elements)
  - `src/hooks/` - Custom React hooks (useLocalStorage, useTimer)
  - `src/context/` - React Context for global state management
  - `src/services/` - Utility functions for localStorage and business logic

- **Data Management**: 
  - Persistent data stored in localStorage (team members, availability, rotation history)
  - In-memory React state for dynamic UI elements (timer, current speaker, session status)
  - All localStorage data serialized as JSON

- **Build Strategy**: Separate build processes for web app and browser extension bundles

## Performance Considerations

- Use React.memo, useCallback, useMemo for table row optimizations
- Proper cleanup of event listeners, setInterval, setTimeout in useEffect
- Minimize localStorage operations to avoid main thread blocking
- Keep data structures minimal for efficient garbage collection

## Key Features to Implement

1. **Team Management**: Add/remove/edit team members via modal interface
2. **Random Speaker Selection**: Fair rotation with round-robin ice-breaker selection
3. **Customizable Timer**: Visual donut countdown with overflow indication
4. **Session Management**: Daily reset of "shared updates" status
5. **Daily Elements**: Date display and random inspirational quotes
6. **Browser Extension Support**: Manifest, background scripts for future tab communication

## Data Storage Schema

localStorage stores:
- Team members array with availability status
- Ice-breaker rotation history with timestamps
- Session state (resets daily)
- Quote display history to avoid repetition

## Future Extensions

- Content scripts for JIRA integration
- Inter-component communication via chrome.runtime messaging
- Background script for advanced browser extension features