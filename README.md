# Real-Time Notification Microservice Platform

A real-time notification microservice platform built with Node.js, Express, WebSockets, PostgreSQL, RabbitMQ, and Jaeger Distributed Tracing.

## Real-Life Project Need

Real-time notifications are essential for modern applications to keep users engaged and informed instantly without requiring page refreshes. Use cases include e-commerce order updates, social media alerts (likes, comments, messages), financial trading platforms (price drops, transaction alerts), and collaborative tools (document edits, task assignments). By using a microservices architecture, this platform allows individual services to scale independently, handles high concurrency via WebSockets, ensures robust decoupling via RabbitMQ, and guarantees complete observability across the distributed system using Jaeger.

## Project Structure

```text
.
├── api-gateway/          # Express API Gateway routing and JWT validation
├── auth-service/         # User authentication, registration, JWT issuance
├── notification-service/ # Notification management and RabbitMQ publishing
├── websocket-service/    # WebSocket connections and real-time broadcasting
├── seeds/                # Database seed files
├── tests/                # General test configurations/scripts
├── docker-compose.yml    # Docker services orchestration
├── README.md             # Project documentation
└── .env.example          # Environment variables template
```

## Architecture Flow Diagram

```mermaid
graph TD
    Client[Client App / Browser]
    
    %% API Requests
    Client -->|1. Register/Login| API_Gateway
    Client -->|3. Create/Get Notifications| API_Gateway
    Client -.->|4. Connect WebSockets w/ JWT| WS_Service
    
    API_Gateway[API Gateway :3000]
    
    %% Service routing
    API_Gateway -->|Route /auth| Auth_Service[Auth Service :3001]
    API_Gateway -->|Route /notifications| Notif_Service[Notification Service :3002]
    
    %% Database interactions
    Auth_Service -->|Read/Write Users| DB[(PostgreSQL :5432)]
    Notif_Service -->|Read/Write Notifications| DB
    
    %% Messaging flow
    Notif_Service -->|Publish Message| RabbitMQ{RabbitMQ :5672}
    RabbitMQ -->|Consume Message| WS_Service[WebSocket Service :8080]
    
    %% Real-time broadcast
    WS_Service -->|Broadcast Notification| Client
    
    %% Tracing
    API_Gateway -.->|Traces| Jaeger[Jaeger UI :16686]
    Auth_Service -.->|Traces| Jaeger
    Notif_Service -.->|Traces| Jaeger
    WS_Service -.->|Traces| Jaeger
```

## Architecture Services

- **API Gateway (Port 3000)**: Routes traffic and validates JWTs for protected routes.
- **Auth Service (Port 3001)**: Handles user registration and login. Issues JWTs.
- **Notification Service (Port 3002)**: Creates and lists notifications. Publishes events to RabbitMQ.
- **WebSocket Service (Port 8080)**: Maintains WebSocket connections authenticated via JWT and broadcasts notifications directly to users.
- **PostgreSQL Database (Port 5432)**: Stores user and notification data.
- **RabbitMQ (Port 5672/15672)**: Handles asynchronous messaging between the Notification and WebSocket services.
- **Jaeger (Port 16686/4318)**: OpenTelemetry collector and UI for distributed tracing.

## Setup and Running

The entire project is containerized and starts with a single command:

```bash
docker-compose up -d --build
```

### Automatic Initialization

- The PostgreSQL database will be automatically created and seeded with a test user from `submission.json`.
- RabbitMQ queues will be asserted automatically by the microservices on startup.

## Testing

Unit tests for `auth-service` and `notification-service` meet the 70% coverage requirement.
To run tests locally:
```bash
cd auth-service
npm install
npm test

cd ../notification-service
npm install
npm test
```

## API Documentation

### Auth Service

**POST /auth/register**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**POST /auth/login**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```
*Returns an `accessToken` (JWT).*

### Notification Service (Protected by API Gateway)

*All requests must include the header `Authorization: Bearer <JWT>`*

**POST /notifications**
```json
{
  "message": "You have a new alert!"
}
```

**GET /notifications**
*Returns a list of notifications for the authenticated user.*

## WebSocket Connections

Connect to the WebSocket server using the JWT obtained from login:
```
ws://localhost:8080/ws?token=<JWT>
```

When a new notification is generated via the `POST /notifications` API, the payload will be automatically broadcast to your active WebSocket connection.

## Distributed Tracing

OpenTelemetry traces are sent to Jaeger.
Access the Jaeger UI at [http://localhost:16686](http://localhost:16686).

Search for traces from the `api-gateway`, `auth-service`, or `notification-service` to see the full request lifecycles.
