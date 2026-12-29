# CAMPUSCONNECT
## Campus Events and Announcements Management System
### CIIS 371 — Internet Technologies and Web Design
### Ghana Communication Technology University

**Student name:** [Insert your full name]  
**Student ID:** [Insert your student ID]  
**Programme:** BSc Information Technology — Level 300  
**Academic year:** 2026/2027  
**Lecturer:** Prof. William Brown-Acquaye  
**Submission date:** [Insert date]

---

## Abstract
CampusConnect is a web application prototype intended to make campus event information and announcements easier for students to access. It provides a public interface for browsing events and notices and an administrator interface for managing those records. The application is implemented with semantic HTML, CSS, client-side JavaScript, a Node.js/Express server and an SQLite database. This report describes the problem, users, requirements, design, implementation, testing approach, deployment considerations and limitations. Test outcomes, screenshots, repository details and deployment evidence must be completed after the application is run and verified.

## 1. Introduction and Background
Students need timely access to information about academic, career, sports and social activities taking place on campus. When event information and notices are distributed through separate channels, students may miss updates or have difficulty finding relevant information. CampusConnect proposes a central web-based point for viewing campus events and announcements.

## 2. Problem Statement
Campus event details and important notices may be scattered across different communication channels. This can make information difficult to locate and may reduce student awareness and participation. The project addresses this problem by providing a centralized interface for publishing and browsing campus information.

## 3. Aim and Objectives
**Aim:** To design and develop a responsive web application for managing and presenting campus events and announcements.

**Objectives:**
- Provide a central page for campus events and announcements.
- Allow users to search for events and filter them by category.
- Allow authorized administrators to create and delete events and announcements.
- Store records persistently in a database.
- Apply responsive design, input validation and basic security controls.
- Test the application and prepare it for deployment.

## 4. Target Users and Requirements
**Primary users:** Students and other campus community members who need to view current events and notices.  
**Administrative user:** An authorized staff member responsible for maintaining event and announcement information.

**Functional requirements:**
1. Visitors can view events and announcements.
2. Visitors can search events by text.
3. Visitors can filter events by category.
4. Administrators can sign in and sign out.
5. Administrators can add and delete events.
6. Administrators can publish and delete announcements.
7. The application stores records in persistent storage.

**Non-functional requirements:** Responsive presentation, understandable navigation, accessible labels, reasonable input limits, server-side validation, password hashing, protected administrative routes and maintainable source code.

## 5. System Design
The application follows a client-server structure. The browser renders the public interface and sends HTTP requests to an Express server. The server validates requests, checks the administrator session for protected operations and reads/writes records in SQLite.

**Main navigation/site map:**
- Home
  - Upcoming Events
    - Search
    - Category Filter
  - Announcements
  - Admin
    - Login
    - Manage Events
    - Manage Announcements
    - Logout

**Wireframe description:** The page begins with a header and navigation, followed by a hero introduction. The events section contains search and category controls above event cards. The announcements section displays notice cards. The admin dialog provides login and, after authentication, event and announcement forms plus delete controls.

## 6. Tools and Technologies
- HTML5 for semantic page structure.
- CSS3 for layout, visual design and responsive behavior.
- JavaScript for browser interactions and API requests.
- Node.js and Express for server-side routes and REST-style endpoints.
- SQLite for persistent event, announcement, administrator and session data.
- bcryptjs for password hashing.
- Express sessions for administrator authentication state.
- Helmet and express-rate-limit for basic security hardening.
- Visual Studio Code for editing and debugging.

## 7. Implementation
The frontend is served from the `public` directory. The Express application exposes endpoints for reading events and announcements, administrator login/session/logout, and protected create/delete operations. The database schema contains administrator, event and announcement tables. The server validates required fields and restricts management endpoints to authenticated administrators.

## 8. Testing and Evaluation
Testing must be completed using `TESTING_CHECKLIST.md`. Include actual test dates, browser, observed results and screenshots. Do not report a test as successful until it has been performed. Evaluate the interface at desktop and mobile widths, check keyboard access and labels, inspect browser console/network errors, and verify that records persist after a server restart.

## 9. Deployment
The application can be deployed to a Node.js hosting service. Because the prototype stores data in SQLite, the chosen host must support persistent disk storage mounted at the `data` directory. Alternatively, the database layer should be migrated to a managed database supported by the host. The production environment must use a strong session secret, a unique administrator password and HTTPS. Insert the final live URL and repository URL here after deployment:
- **Live application:** [Add verified URL]
- **Source repository:** [Add repository URL]

## 10. Limitations and Future Improvements
The prototype currently uses a single administrator account configured through environment variables. It does not yet provide student accounts, event registration, email notifications, multiple administrator roles or a managed cloud database. Future work may add these features, automated tests, richer audit logging and improved accessibility evaluation.

## 11. Conclusion
CampusConnect demonstrates a web-based approach to centralizing campus events and announcements. Its frontend, server routes, database persistence and administrator workflow provide a foundation for further testing and deployment. The final submission should include verified test evidence, deployment and repository links, screenshots and a clear explanation of the student's own contribution.

## References
- Ghana Communication Technology University. (2026/2027). *CIIS 371: Internet Technologies and Web Design — Course Outline*.
- MDN Web Docs. https://developer.mozilla.org/
- Express documentation. https://expressjs.com/
- Node.js documentation. https://nodejs.org/docs/
- SQLite documentation. https://www.sqlite.org/docs.html
- W3C Web Accessibility Initiative. https://www.w3.org/WAI/
- OWASP Top 10. https://owasp.org/www-project-top-ten/

## AI Assistance Declaration
AI-assisted tools were used to support initial code drafting, project structuring and documentation. The student must review, adapt, test and understand the submitted work, and disclose the assistance in the manner required by the university. The student is responsible for verifying all claims and being able to explain the implementation during the individual oral defence.
