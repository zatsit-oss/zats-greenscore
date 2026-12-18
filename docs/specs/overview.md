# Project Overview

## Context

**zats-greenscore** is a hybrid web/desktop application for evaluating the eco-design of digital projects. It supports two evaluation frameworks:

- **API Green Score**: inspired by the [API Green Score](https://github.com/API-Green-Score/APIGreenScore) initiative, it implements their questionnaire for APIs (architecture, design, usage, logs).
- **EROOM**: the EROOM Optimization Framework (EOF v1.1) by [Boavizta](https://boavizta.org/eroom/la-genese), which assesses the optimization potential of any digital service (quick diagnosis, then an advanced diagnosis over 6 categories).

A project can hold one evaluation per framework.

## Problem Solved

Both questionnaires are published as spreadsheets (an Excel file for API Green Score, a Google Sheets file for EROOM), which limits:
- Accessibility for non-technical users
- Engagement and user experience
- The ability to track multiple projects over time
- Team collaboration

## Solution

A modern, lightweight web application that:
1. Transforms the static questionnaire into a dynamic interface
2. Calculates the score in real time
3. Allows managing multiple projects
4. Remains eco-designed itself (consistent with the project's philosophy)

## Goals

### Short term
- [x] Interactive questionnaire interface
- [x] Real-time score calculation
- [x] Management of multiple projects (local storage)
- [x] Desktop application with Tauri
- [x] EROOM evaluation (EOF v1.1) alongside API Green Score
- [x] JSON import/export of projects (backup)
- [ ] PDF export of results

### Long term
- [ ] Multi-language support
- [ ] Team collaboration
- [ ] Alternative storage backend (cloud)
- [ ] Customizable questionnaires
- [ ] Analytics and improvement tracking

## Target Audience

- **API developers** wishing to evaluate the environmental impact of their APIs (API Green Score)
- **Product and tech teams** assessing the optimization potential of a digital service (EROOM)
- **Architects** seeking to apply eco-design best practices
- **DevOps/SRE teams** responsible for the infrastructure
- **Product Owners** aware of the environmental impact of digital technology

## Guiding Principles

1. **Lead by example** - The application must itself be eco-designed
2. **Simplicity** - Clear and intuitive interface
3. **Lightweight** - Minimal footprint (no heavy JS framework)
4. **Offline-first** - Works without an internet connection
5. **Open source** - Community contribution encouraged
