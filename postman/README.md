# API Testing Documentation

**Author:** Suvan Gururaj (23bcs129)

> **Note:** The `connect.sid` value needs to be passed into Postman Cookies (or as `Cookie` header) after signing in. Ensure the environment variable `{{session_cookie}}` is populated.

---

## A. Authentication APIs

### 1. `GET /auth/user`
Works correctly.
- **When not signed in:** `false` - not authenticated
- **When signed in (and cookie passed in Postman):** Returns user details

### 2. `GET /auth/logout`
Works correctly.
- **When signed out:** Same result = redirects to login page
- **When signed in:** Logs out of the session and redirects to login page

### 3. `POST /auth/role`
- **When signed out:** `false` + unauthorized, please sign in
- **When already having a role:** `false` + role already set
- **When trying to set a nonexistent role:** `false` + invalid role
- **When new user without a role:** `true` + assigns role correctly

---

## B. Course APIs (Course Controller)

### 1. `GET /api/courses`
- **When signed out:** `false` + unauthorized
- **When student:** Returns all existing courses along with details and student count
- **When teacher:** Returns all existing courses along with details and student count

### 2. `GET /api/courses/my`
- **When signed out:** `false` + teachers only
- **When student:** `false` + teachers only
- **When teacher:**
  - **No courses:** Returns empty list
  - **Has courses:** Returns list of all courses belonging to the teacher

### 3. `GET /api/courses/:id/students`
- **When signed out:** `false` + teachers only
- **When student:** `false` + teachers only
- **When teacher:**
  - **ID not in course list:** `false` + server error fetching students
  - **ID in course list but not belonging to teacher:** `false` + course not found
  - **ID belongs to teacher (no students):** Returns empty list
  - **ID belongs to teacher (has students):** Returns list of students with details

### 4. `POST /api/courses`
- **When signed out:** `false` + teachers only
- **When student:** `false` + teachers only
- **When teacher:**
  - **When title and description provided:** New course created
  - **When same data as existing course:** New course created with a different ID
  - **When title same but description different:** New course created with a different ID
  - **When no title, but has description:** `false` + title and desc required
  - **When has title, but no description:** `false` + title and desc required
  - **When no title, no description:** `false` + title and desc required
  - **When title provided but description is non-text:** `false` + server error
  - **When description provided but title is non-text:** `false` + server error
  - **When both are non-text:** `false` + server error

### 5. `PUT /api/courses/:id`
- **When signed out:** `false` + teachers only
- **When student:** `false` + teachers only
- **When teacher:**
  - **When course does not exist (empty body):** `false` + title and desc required
  - **When course does not exist (with body):** `false` + server error
  - **When not owning course:** `false` + course not found
  - **When owning course:** `true` + returns updated course details

### 6. `DELETE /api/courses/:id`
- **When signed out:** `false` + teachers only
- **When student:** `false` + teachers only
- **When teacher:**
  - **When not owning course:** `false` + course not found
  - **When course does not exist:** `false` + server error
  - **When owning course:** `true` + enrollments deleted 

### 7. `DELETE /api/courses/:id/students/:studentId`
*(No comment description in `coursecontroller.js`)*
- **When signed out:** `false` + teachers only
- **When student:** `false` + teachers only
- **When teacher:**
  - **When not owning course (real student):** `false` + course not found
  - **When not owning course (fake student):** `false` + course not found
  - **When course does not exist (real student):** `false` + server error
  - **When course does not exist (fake student):** `false` + server error
  - **When owning course (real student):** `true` + student removed successfully
  - **When owning course (fake student):** `false` + server error

---

## C. Course APIs (Enroll Controller)

### 1. `GET /api/enroll/my`
- **When signed out:** `false` + students only
- **When teacher:** `false` + students only
- **When student:**
  - **No courses:** Returns empty list
  - **Has courses:** Returns list of courses enrolled by the student

### 2. `POST /api/enroll/:courseId`
- **When signed out:** `false` + students only
- **When teacher:** `false` + students only
- **When student:**
  - **When course does not exist:** `false` + server error
  - **When course exists and enrolled:** `false` + already enrolled
  - **When course exists and not enrolled:** `true` + enrolled successfully

### 3. `DELETE /api/enroll/:courseId`
- **When signed out:** `false` + students only
- **When teacher:** `false` + students only
- **When student:**
  - **When course does not exist:** `false` + server error
  - **When course exists and enrolled:** `true` + unenrolled successfully
  - **When course exists and not enrolled:** `false` + enrollment not found
