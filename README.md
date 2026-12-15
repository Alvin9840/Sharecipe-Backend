# Sharecipe Backend

This repository contains the Sharecipe REST API. Express handles API requests, Clerk verifies signed-in users, and Mongoose stores users, posts, recipes, likes, and comments in MongoDB. The frontend is maintained in the [Sharecipe-Frontend repository](https://github.com/Alvin9840/Sharecipe-Frontend).

## Tech stack

- Node.js 20.9 or later and Express 4
- Clerk Express SDK for session verification
- MongoDB and Mongoose 8
- Local image storage for development

## Project structure

```text
Sharecipe-Backend/
├── app.js
├── middleware/auth.js       # Clerk authentication and local profile lookup
├── models/                  # User, Post, and Comment schemas
├── routes/                  # User, post, comment, and image upload routes
├── uploads/                 # Created automatically for uploaded images
├── .env.example
└── package.json
```

## Run locally

Clone this repository and enter its directory:

```powershell
git clone https://github.com/Alvin9840/Sharecipe-Backend.git
cd Sharecipe-Backend
```

### 1. Configure environment variables

Copy the example file in this directory:

```powershell
Copy-Item .env.example .env
```

Set your MongoDB connection string and the Clerk keys from the Clerk Dashboard:

```env
MONGODB_URL=mongodb+srv://<username>:<password>@<cluster>/<database>?retryWrites=true&w=majority
CLERK_PUBLISHABLE_KEY=pk_...
CLERK_SECRET_KEY=sk_...
PORT=8000
FRONTEND_URL=http://localhost:3000
API_URL=http://localhost:8000
```

`PORT`, `FRONTEND_URL`, and `API_URL` are optional for local development. For MongoDB Atlas, configure the database user and network access list. Do not commit `.env` or credentials.

### 2. Install dependencies

```powershell
npm ci
```

### 3. Start the API

Development mode (restarts when files change):

```powershell
npm run dev
```

Or run a regular Node.js process:

```powershell
npm start
```

After connecting to MongoDB, the API listens at `http://localhost:8000` by default. `GET /` is a public health endpoint. The server will not start without the MongoDB and Clerk keys.

The backend is plain Node.js and does not need a separate compilation step. `npm ci` installs the locked dependencies, and `npm start` runs `app.js`.

### 4. Start the frontend

In another terminal, clone and configure the [Sharecipe-Frontend repository](https://github.com/Alvin9840/Sharecipe-Frontend), then run `npm run dev`. Set `NEXT_PUBLIC_API_BASE_URL` to the API URL when it is not `http://localhost:8000`.

## Authentication and access

Clerk middleware verifies session tokens sent in the `Authorization: Bearer <token>` header. Public endpoints are `GET /` and `GET /post`. All user profile, post creation, like, comment, deletion, and image upload actions require a valid Clerk session. Write handlers derive the local user ID from the verified Clerk identity instead of trusting a user ID supplied in the request body. A user can only delete comments they authored.

The frontend sends the active session token through the Axios client. The backend also checks the request origin with `FRONTEND_URL` (default: `http://localhost:3000`).

## API reference

Request bodies use JSON. Errors are returned as JSON with a `message` field.

### Users: `/user`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/user` | Signed-in | Create or refresh the MongoDB profile using the authenticated Clerk account. The request body is ignored. |
| `GET` | `/user/me` | Signed-in | Return the current user's MongoDB profile. |

### Posts: `/post`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `GET` | `/post` | Public | List posts newest first, populating authors, likes, and comment authors. |
| `POST` | `/post` | Signed-in | Create a text post or recipe. |
| `PUT` | `/post/like/:postId` | Signed-in | Like or unlike a post for the current user. Pass `{ "isLike": true }` to like, or `false` to unlike. |

Text post body:

```json
{ "postType": "text", "postText": "A short update", "imageUrl": "" }
```

Recipe post body (the title is stored in `postText`):

```json
{
  "postType": "recipe",
  "postText": "Simple pancakes",
  "imageUrl": "http://localhost:8000/uploads/example.jpg",
  "recipe": {
    "servings": 2,
    "prepTime": 10,
    "cookTime": 15,
    "ingredients": ["1 cup flour", "1 egg"],
    "instructions": ["Mix the ingredients", "Cook in a hot pan"]
  }
}
```

Recipes require a title, a positive whole-number serving count, at least one ingredient, and at least one instruction.

### Comments: `/comment`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/comment` | Signed-in | Add a comment to a post. Pass `{ "commentText": "...", "post": "<postId>" }`. The author is taken from the verified session. |
| `DELETE` | `/comment/:commentId` | Comment author | Delete a comment authored by the current user and remove its ID from the parent post. |

### Images: `/upload`

| Method | Path | Access | Description |
| --- | --- | --- | --- |
| `POST` | `/upload` | Signed-in | Upload a JPEG, PNG, GIF, or WebP image as `{ "imageData": "data:image/jpeg;base64,..." }`. Returns `{ "imageUrl": "..." }`. |

Uploads are limited to 5 MB and validated by file signature. The server stores files in `Sharecipe-Backend/uploads` and serves them from `/uploads/<filename>`.

## Data models

- **User**: Clerk user ID, display name, primary email, and profile image URL
- **Post**: type, text/title, image URL, optional recipe details, author, likes, comments, and creation time
- **Recipe details**: serving count, optional prep/cook times, ingredient lines, and instruction steps
- **Comment**: text, post, author, and creation time

## Deployment note

Image files are stored on the backend's local filesystem. This works for local development and persistent single-server deployments. For serverless or multi-instance hosting, replace local storage with a persistent object storage service and set `API_URL` to the deployed API origin.
