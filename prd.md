# Product Requirements Document (PRD)

# Project Title

## Civic-Eye: AI-Powered Smart City Hazard Reporting System (Web Application)

# Version

1.0

# Prepared For

IOMP Review / Major Project

# Prepared By

Project Team (Add Student Names)

# Date

April 2026

---

# 1. Executive Summary

Civic-Eye is an intelligent web-based civic complaint management system designed to bridge the gap between citizens and municipal authorities.

Citizens can report hazards such as potholes, garbage overflow, broken streetlights, water leakage, drainage blockage, and road damage using a web application. They can upload an image, use browser camera, allow GPS location, or manually select location on map.

The system uses Artificial Intelligence (Computer Vision) to validate images, detect hazard type, reject spam uploads, combine duplicate complaints, and assign severity levels.

Authorities access an admin dashboard to monitor complaints, assign departments, update status, view hotspots, and improve urban maintenance efficiency.

---

# 2. Problem Statement

Current municipal complaint systems face major problems:

* Manual complaint registration is slow
* Fake / irrelevant complaints waste resources
* Duplicate complaints create confusion
* No automatic prioritization exists
* Poor transparency for citizens
* No location intelligence for planning
* Slow issue resolution

This results in poor public satisfaction and inefficient city operations.

---

# 3. Vision Statement

To create a smart, AI-enabled complaint platform where every citizen becomes a digital city inspector and every complaint is processed intelligently.

---

# 4. Goals & Objectives

## Primary Goals

1. Enable quick complaint submission via web app
2. Automatically verify complaints using AI
3. Detect hazard type from images
4. Prioritize complaints by severity
5. Merge duplicate complaints
6. Improve transparency through tracking
7. Help government plan repairs efficiently

## Academic Goals

1. Apply AI in real-world civic use case
2. Demonstrate full-stack web development
3. Implement geospatial database concepts
4. Build scalable system architecture

---

# 5. Target Users

## Citizens

Residents who want to report public hazards.

## Municipal Admins

Officials managing city complaints.

## Department Staff

* Roads Department
* Sanitation Department
* Electrical Department
* Water Board

---

# 6. Product Scope

## In Scope

* Web-based complaint portal
* Camera image capture
* Image upload
* Browser GPS capture
* Manual map pin selection
* AI detection engine
* Duplicate report handling
* Severity scoring
* Complaint status tracking
* Admin dashboard
* Heatmaps
* Notifications

## Out of Scope (Phase 1)

* Native mobile apps
* Voice assistant
* Drone integration
* Predictive analytics

---

# 7. User Roles

## Role 1: Citizen

Can:

* Register/Login
* Submit complaint
* Upload image
* Use camera
* Add GPS/manual location
* Track complaint
* View history

## Role 2: Admin

Can:

* View all complaints
* Filter complaints
* Assign department
* Change status
* View maps
* Generate reports

## Role 3: Department Staff

Can:

* View assigned complaints
* Update progress
* Mark resolved
* Upload completion proof

---

# 8. Core Features

---

# 8.1 Citizen Complaint Portal

## Functionalities

* User authentication
* Upload image
* Browser camera capture
* Auto GPS detection
* Manual map location
* Submit complaint
* Track complaint status
* Notification alerts

---

# 8.2 AI Engine

## Modules

### Image Validation

Reject:

* Selfies
* Blank images
* Blurry photos
* Non-hazard uploads

### Hazard Detection

Detect:

* Pothole
* Garbage
* Broken streetlight
* Water leakage
* Road damage

### Severity Scoring

Outputs:

* Low
* Medium
* High

### Duplicate Detection

Check:

* Nearby location
* Same issue type
* Similar time

Then:

* Merge complaints OR
* Increase priority count

---

# 8.3 Admin Dashboard

## Features

* Live complaint list
* Search/filter
* Status management
* Department assignment
* Heatmap of hotspots
* Charts & analytics
* Resolution tracking

---

# 8.4 Notifications

Notify citizen when:

* Complaint submitted
* Assigned
* Work started
* Resolved

---

# 9. Functional Requirements

## FR-1 User Login

System shall support citizen/admin login.

## FR-2 Complaint Submission

System shall accept image + location.

## FR-3 AI Validation

System shall verify image relevance.

## FR-4 Hazard Classification

System shall identify issue type.

## FR-5 Severity Score

System shall calculate priority.

## FR-6 Duplicate Detection

System shall combine duplicate reports.

## FR-7 Status Tracking

Citizen shall track complaint lifecycle.

## FR-8 Admin Assignment

Admin shall assign complaint to department.

---

# 10. Non-Functional Requirements

## Performance

* Submission under 5 seconds
* Dashboard load under 3 seconds

## Security

* JWT authentication
* Password hashing
* Role access control

## Scalability

* 1000+ active users

## Availability

* 99% uptime target

## Usability

* Beginner-friendly UI

---

# 11. System Architecture

```text id="vhw9p4"
Citizen Web Portal
        ↓
Frontend (React)
        ↓
FastAPI Backend
        ↓
AI Engine + PostgreSQL + Cloud Storage
        ↓
Admin Dashboard + Notifications
```

---

# 12. Recommended Technology Stack

## Frontend

* React.js + Vite
* Tailwind CSS

## Backend

* FastAPI (Python)

## AI / ML

* YOLOv8
* OpenCV
* PyTorch

## Database

* PostgreSQL
* PostGIS

## Storage

* Cloudinary / AWS S3

## Maps

* Leaflet.js

## Notifications

* Firebase / EmailJS

---

# 13. Database Entities

* Citizen
* Report
* Admin
* Department
* Notification

---

# 14. Main Workflow

## Complaint Lifecycle

1. Citizen opens web app
2. Uploads photo / uses camera
3. GPS captured or map pin selected
4. Complaint submitted
5. Backend receives request
6. AI validates image
7. Hazard detected
8. Severity calculated
9. Duplicate check done
10. Stored in database
11. Admin views dashboard
12. Department assigned
13. Status updated
14. Citizen notified

---

# 15. Duplicate Complaint Logic

If:

* Same hazard type
* Same location radius
* Similar recent time

Then:

* Do not create separate ticket
* Increase complaint count
* Raise priority

---

# 16. Success Metrics

* Number of complaints submitted
* Spam reduction %
* Duplicate reduction %
* Average resolution time
* User satisfaction
* Active users

---

# 17. Risks & Mitigation

## Poor Image Quality

Use blur detection.

## Wrong GPS

Provide manual map pin option.

## Duplicate Spam

Use AI + database duplicate logic.

## Low Adoption

Simple UI + rewards system.

---

# 18. Future Enhancements

* Native Android app
* Voice complaint reporting
* Multilingual support
* Smart route planning
* Citizen reward points
* Predictive city maintenance

---

# 19. Business Value

* Reduces inspection manpower
* Faster issue resolution
* Better contractor accountability
* Data-driven urban planning
* Smart city SaaS opportunity

---

# 20. Timeline

## Month 1

Dataset collection + AI model training

## Month 2

Backend + Database setup

## Month 3

Frontend web app + dashboard

## Month 4

Testing + deployment + documentation

---

# 21. Conclusion

Civic-Eye is a practical and high-impact smart governance solution. By combining citizen participation with AI automation, the platform reduces manual workload, improves transparency, and enables faster civic issue resolution.

It is ideal as a final-year academic project and scalable for real-world smart city deployment.
