# Citizen Complaint & Smart City Grievance Management System

A web-based platform designed to simplify and modernize the process of reporting, managing, and tracking civic complaints. The system provides a centralized communication channel between citizens and government authorities, improving transparency, accountability, and efficiency in public grievance management.

---

## 1. Project Overview

The **Citizen Complaint & Smart City Grievance Management System** is a web application that enables citizens to submit complaints about civic issues and track their resolution status online.

Traditional complaint management processes often involve manual paperwork, physical visits to government offices, and delays in communication. This project provides a digital solution where citizens can report problems, while administrators can manage complaints, assign priorities, update statuses, and monitor the overall grievance resolution process.

The system supports separate access for citizens and administrators, ensuring that each user can access the features relevant to their role.

## 2. Objectives

- Provide an online platform for submitting civic complaints.
- Reduce manual complaint registration processes.
- Enable citizens to track complaint status.
- Improve communication between citizens and government departments.
- Help administrators manage complaints efficiently.
- Maintain complaint records digitally.
- Improve transparency and accountability.
- Support better civic service management.

## 3. Key Features

### Citizen Features

- Citizen registration and login.
- Secure password handling.
- Citizen dashboard.
- Submit new civic complaints.
- Select complaint categories.
- Upload complaint images and videos.
- Provide complaint descriptions and location details.
- Track complaint status.
- View complaint history.
- Receive complaint updates.
- Access community-related features.
- Interact with the help assistant.

### Administrator Features

- Separate administrator login.
- Admin dashboard.
- View and manage citizen complaints.
- Monitor complaint details.
- Update complaint status.
- Manage citizen information.
- Handle complaint priorities.
- Manage public announcements.
- View reports and dashboard information.
- Monitor grievance resolution activities.

### Public Features

- Government-style homepage.
- About and services sections.
- Civic service information.
- Public announcements.
- Complaint registration information.
- Citizen and administrator login access.

## 4. Technologies Used

|          Component            |           Technology          |
|-------------------------------|-------------------------------|
|           Frontend            |             HTML5             |
|           Styling             |             CSS3              |
|   Client-side functionality   |           JavaScript          |
|           Backend             |            Java 17            |
|       Backend Framework       |       Spring Boot 3.4.5       |
|           Security            |         Spring Security       |
|       Password Encryption     |             BCrypt            |
|         Data Persistence      |         Spring Data JPA       |
|           Database            |           H2 Database         |
|           Build Tool          |              Maven            |
|            Mapping            |             Leaflet           |
|            Charts             |             Chart.js          |
|          Deployment           |              Render           |
|        Version Control        |          Git and GitHub       |

## 5. System Architecture

The application follows a client-server architecture.

1. The citizen or administrator accesses the frontend through a web browser.
2. The frontend sends HTTP requests to the Spring Boot backend.
3. The backend processes requests using application logic and Spring Data JPA.
4. Data is stored and retrieved from the H2 database.
5. The backend returns responses to the frontend.
6. The frontend displays the requested information to the user.

### Architecture Flow

```text
             USER
               |
               v
         WEB BROWSER
               |
               v
       FRONTEND APPLICATION
        HTML, CSS, JavaScript
               |
               | HTTP Requests
               v
        SPRING BOOT BACKEND
              Java 17
               |
        -------------------
        |        |        |
        v        v        v
     Security  Services  Controllers
        |        |        |
        -------------------
               |
               v
         SPRING DATA JPA
               |
               v
           H2 DATABASE
```

## 6. User Roles

### Citizen

Citizens can register, log in, submit complaints, upload supporting media, view complaint information, and track resolution progress.

### Administrator

Administrators can log in separately, view submitted complaints, manage complaint statuses, monitor citizens, publish announcements, and access administrative information.

## 7. Project Structure

The project is organized into frontend and backend components.

```text
Citizen-Smart-City-Portal/
│
├── frontend/
│   ├── index.html
│   ├── style.css
│   ├── app.js
│   └── i18n/
│
├── backend/
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/
│   │   │   │   └── com/smartcity/portal/
│   │   │   │       ├── config/
│   │   │   │       ├── controller/
│   │   │   │       ├── model/
│   │   │   │       ├── repository/
│   │   │   │       ├── service/
│   │   │   │       └── ...
│   │   │   │
│   │   │   └── resources/
│   │   │       └── application.properties
│   │   │
│   │   └── test/
│   │
│   ├── pom.xml
│   └── ...
│
└── README.md
```

*Note: The folder structure above is a reference structure. Adjust folder names to match your actual repository.*

## 8. Software Requirements

- Java Development Kit (JDK) 17.
- Apache Maven.
- Visual Studio Code, IntelliJ IDEA, or Eclipse.
- Modern web browser.
- Git.
- Internet connection for external libraries and deployment.

## 9. Installation and Setup

### Step 1: Clone the Repository

```bash
git clone https://github.com/tchkrishna/Citizen-Complaint-Portal.git
```

Move into the project directory:

```bash
cd Citizen-Smart-City-Portal
```

### Step 2: Configure the Backend

Open the backend folder:

```bash
cd backend
```

Install dependencies and build the application:

```bash
mvn clean install
```

### Step 3: Run the Backend

Execute:

```bash
mvn spring-boot:run
```

The Spring Boot backend will start on:

```text
http://localhost:8080
```

### Step 4: Run the Frontend

Open the frontend folder and run `index.html` using a local development server, such as the VS Code Live Server extension.

Configure the frontend API base URL to point to the backend:

```javascript
const API_BASE_URL = "http://localhost:8080";
```

For local testing, the frontend and backend must be configured to communicate with each other.

## 10. Frontend and Backend Connection

The frontend communicates with the backend through REST API endpoints.

Example API helper:

```javascript
async function api(path, opts = {}) {
    const headers = new Headers(opts.headers || {});

    if (!(opts.body instanceof FormData) &&
        !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    const response = await fetch(
        `${API_BASE_URL}/api${path}`,
        {
            ...opts,
            headers
        }
    );

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            data.message || data.error || "Request failed"
        );
    }

    return data;
}
```

The API base URL must point to the backend server.

For production deployment:

```javascript
const API_BASE_URL = "https://citizen-complaint-portal-5ol7.onrender.com/";
```

Replace the example URL with the actual backend Render URL.

### CORS Configuration

Since the frontend and backend may run on different domains, Cross-Origin Resource Sharing (CORS) must be configured in Spring Boot.

The backend should allow requests from the actual frontend origin.

The CORS configuration should specify:

- Allowed frontend origin.
- Allowed HTTP methods.
- Allowed request headers.
- Credential settings, if cookie-based authentication is used.

## 11. Database

The project uses the H2 Database for data storage.

H2 is a lightweight Java-based relational database that can be used for development and testing.

The database stores application information such as:

- Citizen details.
- Administrator details.
- Complaint records.
- Complaint status information.
- Complaint history.
- Announcements.
- Uploaded media metadata.
- Other application-related records.

Database configuration is maintained in:

```text
backend/src/main/resources/application.properties
```

The H2 Console may be available at:

```text
http://localhost:8080/h2-console
```

The JDBC URL and credentials must match the project's actual database configuration.

**Deployment note:** If using H2 file storage on Render, verify persistent storage configuration. Data stored on an ephemeral filesystem can be lost when the service restarts or is redeployed. A persistent disk or managed database is recommended for production data.

## 12. Security

The application uses Spring Security to protect backend resources.

Security features include:

- Separate citizen and administrator access.
- Password hashing using BCrypt.
- Authentication and authorization.
- Role-based access restrictions.
- Protected complaint and administrative endpoints.
- CORS configuration for frontend-backend communication.

HTTPS should be used for production deployment to protect information transmitted between the browser and server.

## 13. API Overview

The following are the main API endpoint groups used by the frontend. Exact request methods and parameters depend on the backend controller implementation.

|          API Endpoint          |           Purpose          |
|--------------------------------|----------------------------|
|         `/api/auth/login`      |         User login         |
|   `/api/auth/register/citizen` |     Citizen registration   |
|    `/api/auth/register/admin`  | Administrator registration |
|       `/api/auth/logout`       |           Logout           |
|         `/api/auth/me`         | Restore/check login session|
|      `/api/public/stats`       | Public dashboard statistics|
|    `/api/public/announcements` |     Public announcements   |
|        `/api/complaints`       |     Complaint operations   |
| `/api/complaints/citizen/{id}` | Citizen complaint records  |
|         `/api/media/{id}`      |    Access complaint media  |
|          `/api/citizens`       |      Citizen management    |
|        `/api/announcements`    |   Announcement management  |
|         `/api/community`       |Community-related operations|
|       `/api/assistant/ask`     |      Help assistant        |
|         `/api/reports`         |   Administrative reports   |

## 14. Deployment on Render

The frontend and backend can be deployed as separate Render services.

### Frontend Deployment

1. Push the frontend source code to GitHub.
2. Create a new Static Site on Render.
3. Connect the GitHub repository.
4. Set the correct frontend root directory.
5. Configure the publish directory according to the project structure.
6. Deploy the frontend.
7. Copy the frontend URL.

### Backend Deployment

1. Push the backend source code to GitHub.
2. Create a new Web Service on Render.
3. Connect the GitHub repository.
4. Set the backend root directory.
5. Configure the build command:

```bash
mvn clean package
```

6. Configure the start command:

```bash
java -jar target/Citizen-Portal-JAR.jar
```

7. Configure environment variables if required.
8. Deploy the backend.
9. Copy the backend URL.

### Connect Frontend and Backend

After deploying both services:

1. Open `app.js`.
2. Set `API_BASE_URL` to the backend Render URL.
3. Configure the backend CORS allowed origin to the frontend Render URL.
4. Verify authentication and API requests.
5. Commit and push changes to GitHub.
6. Redeploy the affected services.

**Important:** Use the exact deployed URLs. Do not add an extra `/api` to `API_BASE_URL`, because the application code already adds `/api` to API paths.

## 15. Testing

The following areas should be tested before project submission:

- Citizen registration.
- Citizen login.
- Administrator login.
- Invalid login handling.
- Complaint submission.
- Image and video upload.
- Complaint tracking.
- Complaint status updates.
- Administrator dashboard.
- Citizen information management.
- Public announcements.
- Frontend-backend connectivity.
- Database persistence.
- Responsive design on desktop and mobile.
- Security and access restrictions.

## 16. Advantages

- Reduces paperwork.
- Saves citizens' time.
- Simplifies complaint submission.
- Improves complaint tracking.
- Provides centralized complaint management.
- Improves communication between citizens and authorities.
- Supports transparent grievance handling.
- Helps administrators monitor complaint resolution.

## 17. Future Enhancements

- Integration with SMS and email notifications.
- Mobile application support.
- Online complaint feedback and rating.
- More detailed administrative reports.
- Integration with government service portals.
- Improved geographical complaint visualization.
- Support for additional regional languages.
- Integration with a production-ready database.
- Advanced complaint analytics and performance monitoring.

## 18. Limitations

- Requires internet connectivity.
- Complaint resolution depends on the concerned government departments.
- External map and library services may require internet access.
- Production deployment requires suitable persistent database storage.
- Notification services require additional configuration and integration.

## 19. Conclusion

The Citizen Complaint & Smart City Grievance Management System provides a digital platform for citizens to report civic problems and monitor their progress. It simplifies the grievance registration process and helps administrators manage complaints through a centralized system.

By using Java, Spring Boot, Spring Security, HTML, CSS, JavaScript, and H2 Database, the project demonstrates how web technologies can support efficient public grievance management and contribute to the development of smarter and more responsive cities.

---

## 20. Author

**Project Title:** Citizen Complaint & Smart City Grievance Management System

**Project Type:** Final Year Academic Project

**Technology Stack:** Java, Spring Boot, HTML, CSS, JavaScript, H2 Database

**Repository: https://github.com/tchkrishna/Citizen-Complaint-Portal.git

**Frontend Deployment:https://citizen-complaint-portal-5ol7.onrender.com/

**Backend Deployment:https://citizen-complaint-portal-5ol7.onrender.com/

---

*This README describes the project and its intended setup. Update the repository links, deployment URLs, actual folder structure, database credentials, and API details to match your final implementation before publishing.*
