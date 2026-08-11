# Social Platform Backend

> A modular REST API backend for an X-style social platform where users can publish posts, interact through likes and comments, follow other users, save posts, manage profiles and settings, upload media, and receive notifications.

This repository contains the **backend only**.

The backend is designed around a conventional REST architecture with a clear separation between:

```text
Routes
  ↓
Controllers
  ↓
Services
  ↓
Models / Data
  ↓
Database
```

Redis is used for fast-access infrastructure and supporting application concerns, while uploads are handled separately from the core social-domain logic.

---

# Table of Contents

- [Overview](#overview)
- [Core Features](#core-features)
- [Architecture](#architecture)
- [Technology Stack](#technology-stack)
- [Project Structure](#project-structure)
- [Application Layers](#application-layers)
- [User System](#user-system)
- [Profiles](#profiles)
- [Posts](#posts)
- [Likes](#likes)
- [Comments](#comments)
- [Follows](#follows)
- [Saved Posts](#saved-posts)
- [Notifications](#notifications)
- [Settings](#settings)
- [Media & Uploads](#media--uploads)
- [Redis](#redis)
- [API Design](#api-design)
- [Error Handling](#error-handling)
- [Validation & Security](#validation--security)
- [Concurrency & Data Integrity](#concurrency--data-integrity)
- [Notification Flow](#notification-flow)
- [Comment Tree](#comment-tree)
- [Caching Strategy](#caching-strategy)
- [Configuration](#configuration)
- [Local Development](#local-development)
- [Production Architecture](#production-architecture)
- [Performance Considerations](#performance-considerations)
- [Observability](#observability)
- [Testing Strategy](#testing-strategy)
- [Engineering Principles](#engineering-principles)
- [Project Status](#project-status)
- [License](#license)

---

# Overview

The platform provides the backend foundation for an X-style social product.

A registered user can:

- Maintain a profile
- Edit profile information
- Configure account settings
- Publish posts
- Like posts
- Comment on posts
- Follow other users
- Unfollow users
- Save posts
- View saved posts
- Receive notifications
- Upload media
- Manage their own social activity

The architecture is intentionally domain-oriented.

Instead of placing every operation inside a single user controller, the backend separates the major social interactions into dedicated modules:

```text
User
 │
 ├── Profile
 ├── Settings
 ├── Posts
 ├── Likes
 ├── Comments
 ├── Follows
 ├── Saved Posts
 └── Notifications
```

This separation makes the application easier to evolve as social features become more complex.

---

# Core Features

## Authentication & Users

The backend provides user-oriented APIs for:

- User creation / registration
- User retrieval
- User updates
- Account information
- Profile management
- Settings management

Authentication details can evolve independently from the social domain.

---

## Posts

Users can:

- Create posts
- Retrieve posts
- Update their own posts
- Delete their own posts
- Attach uploaded media where supported
- View engagement information

A post is the central social entity around which likes, comments, saves, and notifications are built.

---

## Likes

Users can interact with posts through likes.

Typical operations:

```text
POST /posts/:postId/like
DELETE /posts/:postId/like
```

The backend should enforce idempotent behavior so repeated requests do not create duplicate likes.

---

## Comments

Users can:

- Create comments
- Reply to comments
- Retrieve comments
- Build nested comment conversations

The project includes a dedicated comment-tree utility:

```text
buildCommentTree.js
```

which indicates that flat comment records can be transformed into a hierarchical structure for API responses.

---

## Follows

Users can follow other users.

Conceptually:

```text
User A
  │
  │ follows
  ▼
User B
```

The follow domain is separate from the user domain so that relationship-specific operations can remain isolated.

Typical operations include:

- Follow user
- Unfollow user
- Check follow state
- Retrieve followers
- Retrieve following users

---

## Saved Posts

Users can save posts for later access.

```text
Post
  │
  └── Saved by User
```

Saved posts are a user-to-post relationship and should be represented independently from likes.

A saved post does not imply a like.

---

## Notifications

The notification system informs users about relevant social activity.

Examples include:

```text
Someone followed you
Someone liked your post
Someone commented on your post
Someone replied to your comment
```

The notification domain has its own:

```text
Controller
Model
Router
Service
```

which keeps notification creation and delivery logic independent from the controllers that trigger the underlying social action.

---

# Architecture

The backend is built with **Node.js + Express.js**, using **MongoDB through Mongoose** as the persistence layer.

```text
                    HTTP Request
                         │
                         ▼
                 ┌───────────────┐
                 │    Router     │
                 └───────┬───────┘
                         │
                         ▼
                 ┌───────────────┐
                 │  Controller   │
                 └───────┬───────┘
                         │
                         ▼
                 ┌───────────────┐
                 │    Service    │
                 └───────┬───────┘
                         │
                ┌────────┴────────┐
                ▼                 ▼
          ┌──────────┐      ┌──────────┐
          │  Model   │      │  Redis   │
          └────┬─────┘      └──────────┘
               │
               ▼
           Database
```

The controller should remain thin.

Business rules belong in services rather than inside route handlers.

---

# Technology Stack

| Technology | Responsibility |
|---|---|
| **Node.js** | JavaScript runtime |
| **Express.js** | HTTP server and REST API |
| **MongoDB** | Primary document database for users, posts, comments, relationships, and notifications |
| **Mongoose** | MongoDB ODM, schemas, models, validation, and database access |
| **Redis** | Cache and fast-access application infrastructure |
| **Multer** | Multipart/file upload handling |
| **JavaScript** | Backend implementation language |
| **Prettier** | Code formatting |
| **Nodemon** | Development process reload |
| **dotenv/config** | Environment configuration |

> **Database stack:** MongoDB with Mongoose. The Mongoose models in `models/` are the application-facing representation of the MongoDB collections and define the document schemas, relationships, validation rules, and query behavior.

---

# Project Structure

The current backend follows a domain-separated structure similar to:

```text
backend/
│
├── controllers/
│   ├── commentController.js
│   ├── errorController.js
│   ├── followController.js
│   ├── likeController.js
│   ├── notificationController.js
│   ├── postController.js
│   ├── profileController.js
│   ├── savedPostController.js
│   ├── settingsController.js
│   └── userController.js
│
├── data/
│
├── models/
│   ├── commentModel.js
│   ├── followModel.js
│   ├── notificationModel.js
│   ├── postModel.js
│   ├── profileModel.js
│   ├── savedPostModel.js
│   └── userModel.js
│
├── routes/
│   ├── commentRouter.js
│   ├── followRouter.js
│   ├── notificationRouter.js
│   ├── postRouter.js
│   ├── profileRouter.js
│   ├── savedPostRouter.js
│   ├── settingsRouter.js
│   ├── uploadRouter.js
│   └── userRouter.js
│
├── services/
│   ├── fieldsUpdate.js
│   └── notification.js
│
├── uploads/
│   ├── avatars/
│   └── comments/
│
├── utils/
│   ├── apiFeatures.js
│   ├── appError.js
│   ├── buildCommentTree.js
│   ├── catchAsync.js
│   ├── nodeMailer.js
│   └── time.js
│
├── app.js
├── config.env
├── hhh.js
├── multer.js
├── package.json
├── package-lock.json
├── redisClient.js
└── server.js
```

The exact directory tree may change as the project grows, but the responsibility boundaries should remain explicit.

## Confirmed Backend Stack

The social backend is built with:

```text
Node.js
  │
  ▼
Express.js
  │
  ├── Controllers / Routes / Services
  │
  ▼
Mongoose
  │
  ▼
MongoDB

Redis ──► caching / fast-access infrastructure
Multer ─► multipart file uploads
NodeMailer ─► email delivery
```

MongoDB is the persistent source of truth, while Mongoose provides the schema/model layer used by the application. Redis is used as supporting infrastructure and should not replace MongoDB as the durable store.


---

# Application Layers

## Routes

Routes define the external API surface.

They should primarily be responsible for:

- HTTP method
- URL structure
- Middleware
- Authentication/authorization middleware
- Passing requests to controllers

Example:

```text
POST /api/posts
GET  /api/posts
GET  /api/posts/:id
PATCH /api/posts/:id
DELETE /api/posts/:id
```

Routes should not contain complex business logic.

---

## Controllers

Controllers translate HTTP requests into application operations.

Examples:

```text
postController
commentController
likeController
followController
notificationController
profileController
savedPostController
settingsController
userController
```

A controller should generally perform:

```text
Request
  ↓
Extract input
  ↓
Call service/model logic
  ↓
Build response
```

Business-heavy logic should be moved to services or dedicated domain utilities.

---

# Services

The project contains reusable service-oriented logic such as:

```text
services/fieldsUpdate.js
services/notification.js
```

This layer is particularly useful for behavior that is triggered by multiple controllers.

For example, notification creation should not be duplicated across:

```text
likeController
commentController
followController
```

Instead:

```text
Social Action
     │
     ▼
Notification Service
     │
     ▼
Notification Model
```

---

# User System

The user model represents the account identity of the platform.

A user can participate in multiple social relationships:

```text
User
 │
 ├── Posts
 ├── Comments
 ├── Likes
 ├── Followers / Following
 ├── Saved Posts
 ├── Notifications
 └── Profile
```

This creates a graph-like social domain around the user entity.

---

# Profiles

The platform separates user identity from profile presentation.

The presence of:

```text
profileModel.js
profileController.js
profileRouter.js
```

provides a dedicated profile domain.

A profile can contain presentation-oriented information such as:

```text
Display name
Bio
Avatar
Cover/media
Location
Website
Other public profile fields
```

The exact fields are defined by the current model.

---

## Profile editing

Profile updates should be handled through a dedicated API rather than allowing arbitrary updates to the complete user document.

Conceptually:

```text
PATCH /profile
        │
        ▼
Validate allowed fields
        │
        ▼
Update profile
        │
        ▼
Return sanitized profile
```

This prevents clients from accidentally modifying protected account fields.

---

# Settings

Settings are treated as a separate domain.

Typical responsibilities include:

- Account preferences
- Privacy-related options
- Notification preferences
- Application preferences
- User-controlled configuration

The separation:

```text
User
Profile
Settings
```

is intentional.

Not every profile field should be considered a user-account field, and not every preference belongs in the profile.

---

# Posts

Posts are the primary content entity.

A simplified relationship model:

```text
User
 │
 └── creates ──> Post
                    │
          ┌─────────┼──────────┐
          ▼         ▼          ▼
        Likes    Comments    Saves
```

A post may contain:

- Author
- Text/content
- Media
- Creation timestamp
- Update timestamp
- Engagement metadata
- Other product-specific fields

The exact schema is defined by `postModel.js`.

---

## Post ownership

Mutating a post must require ownership or an explicitly authorized administrative permission.

Conceptually:

```text
PATCH /posts/:id

        │
        ▼
Authenticated?
        │
        ▼
Does post exist?
        │
        ▼
Is current user the owner?
        │
        ├── no → 403
        │
        └── yes → update
```

This check belongs on the backend.

---

# Likes

Likes represent a user-to-post interaction.

The system should prevent duplicate relationships:

```text
User A ──likes──> Post X
```

should not become:

```text
User A ──likes──> Post X
User A ──likes──> Post X
User A ──likes──> Post X
```

The backend should enforce uniqueness at the application and, where possible, database level.

---

## Like flow

```text
Client
  │
  │ POST like
  ▼
Like Controller
  │
  ▼
Validate user/post
  │
  ▼
Create relationship
  │
  ├── update engagement state
  │
  └── notification
```

When the post author is different from the actor, a notification can be created.

---

# Comments

Comments are modeled independently because they have their own lifecycle.

A comment can:

- Belong to a post
- Belong to an author
- Reply to another comment
- Contain text
- Potentially contain uploaded media
- Trigger notifications

---

# Comment Tree

The presence of:

```text
utils/buildCommentTree.js
```

indicates an explicit transformation from a flat comment collection into a hierarchical tree.

Conceptually, the stored data can be:

```text
Comment A
Comment B
  parent = A
Comment C
  parent = B
Comment D
  parent = A
```

and returned to clients as:

```text
Comment A
├── Comment B
│   └── Comment C
└── Comment D
```

This approach allows the database to keep comments relatively simple while the API provides a nested structure suitable for the client.

---

## Comment tree considerations

For large threads, avoid repeatedly querying the database once per parent comment.

Prefer:

```text
Fetch comments
      ↓
Build in memory
      ↓
Return tree
```

rather than:

```text
Fetch root
  ↓
Fetch replies
  ↓
Fetch replies of replies
  ↓
...
```

which can create an N+1 query pattern.

---

# Follows

The follow domain represents a directed relationship:

```text
Follower
   │
   │ follows
   ▼
Following
```

Unlike a friendship, following is directional.

Therefore:

```text
A follows B
```

does not imply:

```text
B follows A
```

---

## Follow flow

```text
User A
  │
  │ follow
  ▼
Follow Controller
  │
  ▼
Validate target
  │
  ▼
Create relationship
  │
  ▼
Notification Service
  │
  ▼
Notify User B
```

The system should prevent:

- Following yourself
- Duplicate follow records
- Invalid user references

unless the product intentionally supports one of these behaviors.

---

# Saved Posts

Saved posts are private user-to-content relationships.

```text
User
 │
 ├── saved → Post A
 ├── saved → Post C
 └── saved → Post F
```

Saving a post should not alter the public engagement meaning of the post.

Unlike likes, saves are generally user-specific and private.

---

## Saved post operations

Typical operations:

```text
Save post
Unsave post
List saved posts
Check saved state
```

The backend should validate that the post exists before creating a saved relationship.

---

# Notifications

Notifications are a first-class domain.

The project contains:

```text
notificationController.js
notificationModel.js
notificationRouter.js
services/notification.js
```

This is an important architectural separation because notifications are generated by many other domains.

---

## Notification sources

Possible notification-producing actions include:

```text
Follow
Like
Comment
Reply
```

Conceptually:

```text
Like Controller
       │
       ▼
Notification Service
       │
       ▼
Notification Model
       │
       ▼
Recipient
```

The same pattern can be used for comments and follows.

---

# Notification Service

A centralized notification service avoids duplicating notification construction.

Instead of:

```text
followController → manually create notification
likeController   → manually create notification
commentController → manually create notification
```

prefer:

```text
Social Action
      │
      ▼
Notification Service
      │
      ▼
Create Notification
```

This makes notification behavior consistent and easier to extend.

---

# Notification Read State

A mature notification model should distinguish between:

```text
Unread
Read
```

The API can expose:

```text
Unread count
Notification list
Mark as read
Mark all as read
```

The exact fields depend on `notificationModel.js`.

---

# Media & Uploads

The project uses Multer-based upload handling.

Current upload organization includes:

```text
uploads/
├── avatars/
└── comments/
```

This suggests media is separated by use case rather than being dumped into one directory.

---

## Upload flow

```text
Client
  │
  │ multipart/form-data
  ▼
Upload Router
  │
  ▼
Multer
  │
  ├── validate file
  ├── determine destination
  └── save/process file
  │
  ▼
Controller
  │
  ▼
Model / resource update
```

Uploads should be validated before being persisted.

---

# Upload Security

File uploads are a major attack surface.

The backend should validate:

- MIME type
- File extension
- File size
- Upload destination
- Filename safety
- User authorization

Do not trust:

```text
original filename
Content-Type header
client-provided extension
```

as proof that a file is safe.

Where possible, inspect file signatures and normalize generated filenames.

---

# Redis

The project includes:

```text
redisClient.js
```

indicating Redis is part of the backend infrastructure.

Redis can be used for:

- Caching
- Frequently accessed user/post data
- Rate limiting
- Temporary state
- Session-related state where applicable
- Notification counters
- High-frequency read optimization

The exact keys and caching policy should remain centralized and documented.

---

# Redis Design Principle

Redis should accelerate the application, not silently become the only source of truth for persistent social data.

Conceptually:

```text
Database
   │
   │ durable truth
   ▼
Post / User / Follow / Comment / Notification
   │
   ▼
Redis
   │
   │ derived / cached state
   ▼
Fast API response
```

If a cache entry disappears, the system should be able to rebuild it from persistent data.

---

# API Design

The API is organized around resources.

Conceptually:

```text
/api/users
/api/posts
/api/comments
/api/follows
/api/likes
/api/notifications
/api/profile
/api/saved-posts
/api/settings
/api/upload
```

The exact prefixes depend on `app.js` and the router registration.

---

# REST Resource Model

## Users

```text
GET    /users
GET    /users/:id
PATCH  /users/:id
```

Actual operations depend on the current implementation.

---

## Posts

```text
GET    /posts
POST   /posts
GET    /posts/:id
PATCH  /posts/:id
DELETE /posts/:id
```

---

## Comments

```text
GET    /posts/:postId/comments
POST   /posts/:postId/comments
DELETE /comments/:id
```

---

## Likes

```text
POST   /posts/:postId/like
DELETE /posts/:postId/like
```

---

## Follows

```text
POST   /users/:id/follow
DELETE /users/:id/follow
GET    /users/:id/followers
GET    /users/:id/following
```

---

## Saved Posts

```text
POST   /posts/:id/save
DELETE /posts/:id/save
GET    /saved-posts
```

---

## Notifications

```text
GET    /notifications
PATCH  /notifications/:id/read
```

These are conceptual API examples; the implementation in the route files remains authoritative.

---

# API Features Utility

The presence of:

```text
utils/apiFeatures.js
```

provides a natural place for reusable API query behavior such as:

```text
Filtering
Sorting
Pagination
Field selection
Search
```

A typical request might conceptually become:

```text
GET /posts?page=2&limit=20&sort=-createdAt
```

and the API feature utility translates those parameters into a controlled database query.

---

# Pagination

Social feeds should not return an unbounded number of posts.

Use pagination consistently.

Possible approaches:

### Page-based

```text
page=1
limit=20
```

### Cursor-based

```text
cursor=<last-post-id>
limit=20
```

Cursor-based pagination is often preferable for high-volume social timelines because new posts can be inserted while a user is scrolling without causing as many duplicates or skips.

The backend can support either approach depending on the current API contract.

---

# Error Handling

The project contains:

```text
utils/appError.js
utils/catchAsync.js
controllers/errorController.js
```

which forms a clear centralized error-handling pattern.

A typical flow is:

```text
Controller
   │
   ▼
throw AppError
   │
   ▼
catchAsync
   │
   ▼
Express error middleware
   │
   ▼
errorController
   │
   ▼
HTTP response
```

This keeps error formatting consistent across the application.

---

# AppError

Application/domain errors should be explicit.

Instead of:

```js
res.status(404).json({
  message: "Not found"
});
```

throughout every controller, a centralized error abstraction can carry:

```text
message
statusCode
status
operational flag
```

This makes the final error response consistent.

---

# Async Error Handling

`catchAsync.js` can be used to avoid repetitive:

```js
try {
  ...
} catch (err) {
  next(err);
}
```

inside every asynchronous controller.

Conceptually:

```text
async controller
      │
      ▼
catchAsync
      │
      ▼
next(error)
      │
      ▼
global error middleware
```

---

# Validation & Security

The backend must assume that all client input is untrusted.

Validate:

```text
User input
Post content
Comment content
IDs
Pagination
Sorting
File uploads
Settings
Profile fields
```

---

## Ownership validation

Any destructive or private operation should verify ownership.

Examples:

```text
Delete post
Edit post
Delete comment
Edit profile
Update settings
Remove saved post
```

A user should not be able to mutate another user's resources simply by changing an ID in the URL.

---

# Authentication vs Authorization

These are separate concepts.

### Authentication

```text
Who is the user?
```

### Authorization

```text
What is the user allowed to do?
```

For example:

```text
Authenticated user
       │
       ▼
Can access API
       │
       ▼
Does this user own Post X?
       │
       ├── no → forbidden
       └── yes → allow update
```

---

# Security Checklist

Before production:

```text
[ ] Authentication middleware applied to protected routes
[ ] Ownership checks implemented
[ ] Input validation enabled
[ ] Rate limiting configured
[ ] CORS restricted
[ ] HTTP security headers configured
[ ] Request body size limits configured
[ ] Upload size limits configured
[ ] Upload MIME/type validation configured
[ ] Sensitive errors hidden in production
[ ] Secrets removed from source code
[ ] Redis credentials protected
[ ] Database credentials protected
[ ] Production logs sanitized
```

---

# Concurrency & Data Integrity

Social interactions can happen concurrently.

For example:

```text
User A likes Post X
User B likes Post X
User C comments on Post X
User D follows User A
```

These operations may arrive at almost the same time.

The backend should rely on database constraints and atomic operations where appropriate.

---

# Duplicate Relationship Protection

Relationships such as likes, follows, and saves should ideally have uniqueness guarantees.

Conceptually:

```text
(userId, postId) → unique like
(userId, targetId) → unique follow
(userId, postId) → unique saved post
```

This prevents duplicated social relationships even if the same request is sent repeatedly.

---

# Notification Flow

A complete social action can look like:

```text
                 User Action
                     │
                     ▼
              Domain Controller
                     │
                     ▼
               Validate action
                     │
                     ▼
             Persist relationship
                     │
                     ▼
             Notification Service
                     │
                     ▼
            Create notification
                     │
                     ▼
             Recipient's inbox
```

The notification should generally be created only after the underlying social action succeeds.

---

# Notification Idempotency

The system should avoid creating duplicate notifications when the same underlying action is retried.

For example:

```text
POST like
   │
   ├── request retries
   │
   └── same logical like
```

should not result in multiple identical notifications.

A robust notification model can include enough metadata to identify its source event.

---

# Comment Tree Performance

Nested comments can become expensive if the database is queried recursively.

Prefer:

```text
1 database query
      ↓
Flat comment list
      ↓
buildCommentTree()
      ↓
Nested response
```

For very large discussions, pagination can be applied at the root-comment level while replies are loaded separately.

---

# Caching Strategy

Not every endpoint needs caching.

Good candidates include:

```text
Public profile
Popular posts
Post engagement counters
Unread notification count
Frequently requested feed segments
```

Avoid aggressive caching for rapidly changing or private data unless invalidation is well defined.

---

## Cache invalidation

For example:

```text
GET profile
   │
   ▼
Redis cache

User edits profile
   │
   ▼
Update database
   │
   ▼
Invalidate profile cache
```

The order matters:

```text
Persistent write
      ↓
Cache invalidation
```

The exact strategy depends on the endpoint.

---

# Feed Architecture

An X-style product eventually requires a feed strategy.

There are two broad approaches:

### Pull model

At read time:

```text
Get users followed by current user
       ↓
Find recent posts
       ↓
Sort
       ↓
Return feed
```

### Push model

When a user publishes:

```text
New post
  ↓
Distribute into follower feeds
```

For an early-stage product, a pull-based feed can be simpler.

At scale, a hybrid approach may be preferable.

The current backend structure can evolve toward either model without changing the core post/follow domains.

---

# Time Utilities

The presence of:

```text
utils/time.js
```

provides a centralized place for time-related formatting and calculations.

Time logic should be kept consistent across the API.

Examples include:

```text
createdAt
updatedAt
notification timestamps
relative time
```

Prefer storing canonical timestamps in the database and formatting them for users at the presentation layer where possible.

---

# Email / Mail Infrastructure

The project includes:

```text
utils/nodeMailer.js
```

which provides a natural abstraction for email delivery.

Potential uses include:

```text
Account emails
Security notifications
Email verification
Password-related messages
Product notifications
```

Email delivery should remain separate from the main controller logic.

---

# Utility Layer

Current utilities include:

```text
apiFeatures.js
appError.js
buildCommentTree.js
catchAsync.js
nodeMailer.js
time.js
```

This is a useful shared foundation.

The utility directory should remain focused on reusable cross-domain helpers.

Domain-specific business rules should remain in their corresponding domain/service layer.

---

# Configuration

Environment-specific values should be kept outside the source code.

A typical configuration may include:

```env
NODE_ENV=development
PORT=3000

DATABASE_URL=

REDIS_URL=

JWT_SECRET=
COOKIE_SECRET=

EMAIL_HOST=
EMAIL_PORT=
EMAIL_USER=
EMAIL_PASSWORD=

CLIENT_URL=
```

The exact variables depend on the authentication, database, email, and deployment configuration used by the application.

---

# Environment Variables

Never commit production credentials.

Recommended:

```text
config.env
```

for local configuration and:

```text
.gitignore
```

for excluding secrets.

Production secrets should be provided through the hosting platform's secret/environment configuration.

---

# Local Development

## Prerequisites

Install:

- Node.js
- npm
- MongoDB
- Redis
- Git

---

## Install dependencies

```bash
npm install
```

---

## Configure environment

Create/configure the environment file expected by the application.

Example:

```env
NODE_ENV=development
PORT=3000
DATABASE_URL=...
REDIS_URL=...
```

Use the variables actually referenced by the project's configuration.

---

## Start development server

With Nodemon:

```bash
npm run dev
```

or use the project's configured npm script.

The exact scripts are defined in:

```text
package.json
```

---

## Start production server

A typical production flow is:

```bash
npm install --production
npm start
```

Use the actual `package.json` scripts as the source of truth.

---

# Production Architecture

A scalable deployment can look like:

```text
                         Internet
                            │
                       Load Balancer
                            │
              ┌─────────────┴─────────────┐
              │                           │
       ┌──────▼──────┐             ┌──────▼──────┐
       │ API Instance│             │ API Instance│
       │   Node.js   │             │   Node.js   │
       └──────┬──────┘             └──────┬──────┘
              │                           │
              └─────────────┬─────────────┘
                            │
                    ┌───────▼────────┐
                    │     Redis      │
                    └───────┬────────┘
                            │
                    ┌───────▼────────┐
                    │ MongoDB / Mongoose │
                    └────────────────┘
```

Uploads can be handled through:

```text
Local persistent storage
```

for simple deployments, or preferably:

```text
Object Storage
    │
    ├── Avatars
    ├── Post media
    └── Comment media
```

for a horizontally scalable production architecture.

---

# Media Storage Evolution

The current project includes local upload directories:

```text
uploads/avatars
uploads/comments
```

This is appropriate for local development and small deployments.

For multiple API instances, local disk becomes problematic because:

```text
Request 1 → Server A → file stored locally
Request 2 → Server B → file not found
```

A production deployment should therefore consider object storage such as:

```text
S3-compatible storage
Cloud object storage
CDN-backed media storage
```

The application should store media metadata/URLs in the database rather than depending on a particular server's local filesystem.

---

# Performance Considerations

## MongoDB Indexes

Because the backend uses **MongoDB + Mongoose**, frequently queried fields should be indexed through Mongoose schema indexes.

Likely candidates include:

```text
Post author
Post createdAt
Comment postId
Comment parentId
Follow followerId
Follow followingId
Like userId
Like postId
SavedPost userId
SavedPost postId
Notification recipientId
Notification read state
```

The exact indexes should be derived from actual query patterns and database execution plans.

---

# Feed Performance

Avoid returning excessively large documents.

For feed endpoints:

```text
SELECT only required fields
LIMIT results
paginate
avoid unnecessary joins/population
```

For example, a feed card may need:

```text
post id
text
author summary
media
createdAt
like count
comment count
viewer like state
viewer saved state
```

It may not need the entire user document.

---

# N+1 Query Avoidance

Be careful with patterns such as:

```text
Fetch 20 posts
   │
   ├── fetch author for post 1
   ├── fetch author for post 2
   ├── fetch author for post 3
   └── ...
```

This can create unnecessary database traffic.

Prefer controlled population, aggregation, batching, or caching depending on the database layer.

---

# Rate Limiting

Public social APIs are highly exposed to abuse.

Rate limiting should be considered for:

```text
Login
Follow
Like
Comment
Post creation
Upload
Notification endpoints
Search
```

More aggressive limits can be applied to expensive operations such as uploads.

---

# Observability

Production debugging should make it possible to answer:

```text
What request failed?
Which user made it?
Which resource was involved?
When did it happen?
How long did it take?
What database/Redis operation failed?
```

Recommended log context:

```text
requestId
userId
route
method
statusCode
duration
resourceId
timestamp
```

Do not log:

```text
passwords
tokens
cookies
private credentials
sensitive personal data
```

---

# Health Checks

A production service should expose a lightweight health endpoint.

Conceptually:

```text
GET /health
```

It can verify application availability and, where appropriate:

```text
Database connectivity
Redis connectivity
```

Avoid making the health endpoint itself dependent on expensive queries.

---

# Testing Strategy

The backend should be tested at multiple levels.

## Unit tests

Test isolated logic:

```text
apiFeatures
buildCommentTree
notification service
time utilities
validation
```

---

## Controller/service tests

Test domain operations:

```text
Create post
Like post
Follow user
Save post
Create comment
Update profile
Update settings
Read notification
```

---

## Integration tests

Test:

```text
HTTP request
    ↓
Router
    ↓
Controller
    ↓
Database
```

with a test database.

---

## Critical social flows

Important end-to-end scenarios include:

### Follow

```text
User A follows User B
       ↓
Relationship created
       ↓
Notification created
       ↓
User B sees notification
```

### Like

```text
User likes post
       ↓
Like created
       ↓
Duplicate prevented
       ↓
Post engagement updated
       ↓
Notification generated
```

### Comment

```text
User comments
       ↓
Comment persisted
       ↓
Comment tree updated
       ↓
Post owner notified
```

### Save

```text
User saves post
       ↓
Saved relationship created
       ↓
Saved post appears in saved collection
```

---

# API Response Consistency

A professional API should use predictable response shapes.

For example:

```json
{
  "status": "success",
  "data": {
    "post": {}
  }
}
```

Errors can follow:

```json
{
  "status": "fail",
  "message": "Post not found"
}
```

The exact response format should remain consistent across controllers.

---

# Domain Boundaries

The backend has several clear domains:

```text
                    Social Platform
                          │
      ┌───────────────────┼───────────────────┐
      │                   │                   │
      ▼                   ▼                   ▼
    Users              Content           Relations
      │                   │                   │
      ├── Profile         ├── Posts            ├── Follow
      └── Settings        ├── Comments         ├── Like
                          └── Media            └── Save
                                │
                                ▼
                           Notifications
```

This structure allows future capabilities to be introduced without making the user controller responsible for the entire product.

---

# Engineering Principles

## 1. Controllers stay thin

Controllers coordinate requests.

They should not become large business-logic files.

---

## 2. Domain behavior is reusable

If a behavior is used by multiple controllers, extract it.

Notifications are a good example:

```text
Like
Comment
Follow
   │
   ▼
Notification Service
```

---

## 3. Database is the source of truth

Redis is an accelerator.

The database owns durable social relationships and content.

---

## 4. Validate ownership server-side

Never rely on the frontend to prevent unauthorized edits.

---

## 5. Make relationship operations idempotent

Likes, follows, and saves should behave predictably when clients retry requests.

---

## 6. Separate public and private data

A profile endpoint should not automatically expose every field stored in the user model.

Return explicit DTO-like projections or sanitized objects.

---

## 7. Design for retries

Mobile clients and browsers can retry requests.

The API should avoid producing duplicate side effects when the same logical request is repeated.

---

# Future Evolution

The current architecture can naturally evolve toward additional social capabilities.

Potential future modules include:

```text
Search
Hashtags
Mentions
Reposts
Quote posts
Direct messages
Blocks
Mute
Reports
Moderation
Content ranking
Trending topics
Push notifications
Email notifications
Analytics
Admin dashboard
```

These can be added as separate domains rather than expanding existing controllers indefinitely.

---

# Project Status

Current backend capabilities represented by the project structure include:

- [x] Node.js backend
- [x] Express REST API
- [x] User management
- [x] Profile management
- [x] Profile editing
- [x] Settings management
- [x] Post management
- [x] Comments
- [x] Nested comment tree construction
- [x] Likes
- [x] Follows
- [x] Saved posts
- [x] Notifications
- [x] Notification service
- [x] Media upload handling
- [x] Avatar uploads
- [x] Comment uploads
- [x] Redis integration
- [x] Centralized error handling
- [x] Async controller utility
- [x] API query utility
- [x] Email utility
- [x] Time utility
- [ ] Full automated test suite
- [ ] Production object-storage abstraction
- [ ] Comprehensive API documentation
- [ ] Full observability stack
- [ ] Advanced feed ranking
- [ ] Moderation system

The checklist is intentionally high-level and should be updated as the implementation evolves.

---

# License

This project is proprietary unless a license is explicitly added to the repository.

Copyright © Project Owner.
