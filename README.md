This is a [Next.js](https://nextjs.org) project that demonstrates access control for Storyblok-powered content across middleware, page, and component layers.


## Project overview

This example shows how to:

- Detect Storyblok visual editor requests and allow previews of protected content.
- Extract group claims from a JWT and propagate them as request headers.
- Enforce access rules at the middleware, page, and component levels.

## Quickstart

First, install dependencies:

```bash
npm install
# or
yarn install
# or
pnpm install
# or
bun install
```

Run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Then open [https://localhost:3000](https://localhost:3000) with your browser to see the result.

## Storyblok setup

You need a Storyblok space and a delivery token to load content and validate visual editor preview requests.

- `STORYBLOK_DELIVERY_API_TOKEN` is used to fetch stories and verify the Storyblok editor token signature.
- `JWT_SECRET` is used to verify the demo JWTs you create locally.

Add the environment variables to your local setup (for example, in `.env.local`).

This repo includes Storyblok datasources and component schemas that can be pushed to the demo environment with the Storyblok CLI.  

>  ‼️ Be sure to push the datasources before pushing the components

```bash
$ storyblok datasources push --space <SPACE_ID>
$ storyblok push components --space <SPACE_ID> --separate-files
```

## Authentication and role simulation

This project uses Bearer tokens only to simulate different roles locally. In a real application, you would typically issue tokens via a trusted auth provider and receive the token via a session. The access control logic in this example is still representative:

- The middleware detects Storyblok visual editor requests.
- The middleware verifies the JWT and extracts the user group claims from the token
- The middleware sets `x-user-authenticated`, `x-user-groups`, and `x-storyblok-editor` headers.
- The page and components check those headers to decide whether to render content.

### Local testing of roles

To test different roles locally:

1. Create a demo JWT on [JWT.io](https://jwt.io/) using the `HS256` algorithm and the `JWT_SECRET` value.
2. Include a `groups` claim (for example: `["retail","premium"]`).
3. Use the ModBox Chrome extension to add an `Authorization` header to your requests: `Bearer <your-token>`.

## About the codebase

Here follows a brief overview of the codebase:

---

## Access Control System

This project implements a multi-layered access control system that validates user permissions at three levels: middleware, page, and component. The system supports role-based access control (RBAC) using JWT tokens and provides seamless integration with the Storyblok visual editor.

### Architecture Overview

```mermaid
flowchart TB
    subgraph Request["📨 Incoming Request"]
        auth["Authorization: Bearer &lt;JWT&gt;"]
    end

    subgraph Middleware["1️⃣ Middleware Layer<br/><code>src/middleware.ts</code>"]
        m1["Parse Storyblok bridge search params"]
        m2["Validate Storyblok editor request<br/>(SHA1 token verification)"]
        m3["Extract user groups from JWT token"]
        m4["Set request headers:<br/>• x-storyblok-editor<br/>• x-user-groups<br/>• x-user-authenticated"]
        m1 --> m2 --> m3 --> m4
    end

    subgraph Page["2️⃣ Page-Level Validation<br/><code>src/app/[[...slugs]]/page.tsx</code>"]
        p1["Fetch story content from Storyblok"]
        p2["Call requireGroupsForPath(requiredGroups)"]
        p3{"User authorized?"}
        p4["403 Forbidden"]
        p5["Continue rendering"]
        p1 --> p2 --> p3
        p3 -->|No| p4
        p3 -->|Yes| p5
    end

    subgraph Component["3️⃣ Component-Level Validation<br/><code>src/storyblok/RequireGroupAccess.tsx</code>"]
        c1{"User has required groups?"}
        c2["Render child content"]
        c3["Return null<br/>(hide content)"]
        c1 -->|Yes| c2
        c1 -->|No| c3
    end

    subgraph Output["✅ Rendered Page"]
        result["Content based on user permissions"]
    end

    Request --> Middleware
    Middleware --> Page
    p5 --> Component
    c2 --> Output
```

### Request Flow Diagram

```mermaid
sequenceDiagram
    participant Client
    participant Middleware as Middleware<br/>(src/middleware.ts)
    participant Page as Page RSC<br/>(page.tsx)
    participant Component as RequireGroupAccess<br/>Component
    participant Response as Rendered Content

    Client->>Middleware: Request with Authorization header (JWT)
    
    Note over Middleware: Extract groups from JWT
    Note over Middleware: Detect Storyblok editor
    Note over Middleware: Set custom headers
    
    Middleware->>Page: Request with x-user-groups,<br/>x-user-authenticated,<br/>x-storyblok-editor headers
    
    Note over Page: Fetch story from Storyblok
    Note over Page: Check story.content.requiredGroups
    
    alt No groups required OR Editor preview OR Has access
        Page->>Component: Render page components
        
        loop For each RequireGroupAccess component
            Note over Component: Check component's required groups
            alt Has required group OR Editor preview
                Component->>Response: Render content
            else No access
                Note over Component: Return null (hide content)
            end
        end
    else User lacks required groups
        Page-->>Client: 403 Forbidden
    end
```

### Validation Layers Explained

#### Layer 1: Middleware (`src/middleware.ts`)

The middleware runs on every matching request and performs the initial authentication processing:

| Task | Description |
|------|-------------|
| **Storyblok Editor Detection** | Validates if the request originates from Storyblok's visual editor by checking SHA1-signed tokens |
| **JWT Token Extraction** | Extracts the Bearer token from the `Authorization` header |
| **Group Extraction** | Decodes and verifies the JWT to extract the user's groups |
| **Header Propagation** | Sets custom headers that downstream handlers can read |

**Headers Set by Middleware:**

| Header | Values | Purpose |
|--------|--------|---------|
| `x-storyblok-editor` | `'true'` \| `'false'` | Indicates if request is from Storyblok editor |
| `x-user-groups` | Comma-separated list | User's group memberships (e.g., `'retail,premium,allAuthenticated'`) |
| `x-user-authenticated` | `'true'` \| `'false'` | Whether JWT was successfully validated |

#### Layer 2: Page-Level Validation (`src/app/[[...slugs]]/page.tsx`)

After the middleware processes the request, the page component enforces access control at the page level:

```mermaid
flowchart TD
    A[Fetch story from Storyblok] --> B[Get story.content.requiredGroups]
    B --> C[Call requireGroupsForPath]
    C --> D{Groups required?}
    
    D -->|No| K[✅ Allow Access]
    D -->|Yes| E{Is Editor Request?<br/>x-storyblok-editor = true}
    
    E -->|Yes| K
    E -->|No| F{User Authenticated?<br/>x-user-authenticated = true}
    
    F -->|No| G[🚫 403 Forbidden]
    F -->|Yes| H{User has any<br/>required group?}
    
    H -->|No| G
    H -->|Yes| K
    
    K --> L[Render Page]

    style G fill:#ff6b6b,color:#fff
    style K fill:#51cf66,color:#fff
    style L fill:#339af0,color:#fff
```

#### Layer 3: Component-Level Validation (`src/storyblok/RequireGroupAccess.tsx`)

For granular content control within a page, the `RequireGroupAccess` component conditionally renders its children:

```mermaid
flowchart TD
    A["Props: { groups: string[], content: Block[] }"] --> B{Is Editor Request?<br/>x-storyblok-editor = true}
    
    B -->|Yes| F[✅ Render content blocks]
    B -->|No| C{No groups required?<br/>groups.length === 0}
    
    C -->|Yes| F
    C -->|No| D{User has any<br/>required group?}
    
    D -->|Yes| F
    D -->|No| E[Return null<br/>Hide content]

    style E fill:#ff6b6b,color:#fff
    style F fill:#51cf66,color:#fff
```

### Supported User Groups

The system supports the following predefined groups:

| Group | Description |
|-------|-------------|
| `brandAbc` | Brand ABC-specific access |
| `retail` | Retail partner access |
| `ambassadors` | Ambassador program members |
| `premium` | Premium tier users |
| `allAuthenticated` | Automatically assigned to all authenticated users |

### Storyblok Editor Preview

The access control system automatically bypasses restrictions when content is being previewed in the Storyblok visual editor. This allows content editors to preview protected content without needing the appropriate group memberships.

**Editor Detection Process:**

```mermaid
flowchart TD
    A[Incoming Request] --> B{version = draft?}
    
    B -->|No| Z[❌ Not Editor Request]
    B -->|Yes| C{Has _storyblok_tk params?<br/>space_id, timestamp, token}
    
    C -->|No| Z
    C -->|Yes| D{Timestamp within<br/>90 minutes?}
    
    D -->|No| Z
    D -->|Yes| E["Compute SHA1 hash:<br/>SHA1(space_id:preview_token:timestamp)"]
    
    E --> F{Computed hash<br/>matches token?}
    
    F -->|No| Z
    F -->|Yes| Y[✅ Valid Editor Request]

    style Z fill:#ff6b6b,color:#fff
    style Y fill:#51cf66,color:#fff
```

**Steps:**

1. Check for `version=draft` in query parameters
2. Validate presence of Storyblok token parameters (`_storyblok_tk[space_id]`, `_storyblok_tk[timestamp]`, `_storyblok_tk[token]`)
3. Verify timestamp is within 90 minutes (prevents replay attacks)
4. Compute SHA1 hash: `SHA1(space_id:preview_token:timestamp)`
5. Compare computed hash with provided token

### Environment Variables

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret key for JWT token verification (HS256) |
| `STORYBLOK_DELIVERY_API_TOKEN` | Storyblok API token used for editor request validation |

### Key Files

| File | Purpose |
|------|---------|
| `src/middleware.ts` | Request preprocessing and header injection |
| `src/lib/auth.ts` | Authentication utilities and group validation |
| `src/app/[[...slugs]]/page.tsx` | Dynamic page with page-level access control |
| `src/storyblok/RequireGroupAccess.tsx` | Component-level conditional rendering |

---

## How to add a new component

To add a new component, you need to do three things:

1. Update the content model, which describes the structure of the content with TypeScript types; see `src/content/content-model.ts`.
2. Create a component that renders the content; see `src/components/`.
3. Register the component in `src/lib/storyblok.ts`

## Validation/Parsing

This project has TypeScript types that describe the content model; however, by default, this content is not validated. To parse the content, find the comment that says `// Parsing: ` and uncomment the lines below.

You can use any validation library you prefer—this project uses [PureParse](https://pureparse.dev/) because this library allows you to [type check the parser](https://pureparse.dev/guide/why-pure-parse.html#why-pureparse).

In this case, when you add a new component, you will also need to update the parsing logic.

## General

For issues related to the Business blueprint, please open issues at the corresponding template repository:

- Nextjs: https://github.com/storyblok/blueprint-business-nextjs/issues
- Nuxt: https://github.com/storyblok/blueprint-business-nuxt/issues
