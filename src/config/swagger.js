const swaggerSpec = {
  openapi: '3.0.0',
  info: {
    title: 'Insurance Policy API',
    version: '1.0.0',
    description: 'API for importing insurance data, searching policies, and scheduling messages.',
  },
  servers: [{ url: 'http://localhost:3000', description: 'Local server' }],
  tags: [
    { name: 'Upload', description: 'Insurance data imports' },
    { name: 'Policies', description: 'Policy search and aggregation' },
    { name: 'Messages', description: 'Scheduled and inserted messages' },
    { name: 'System', description: 'Health and CPU testing' },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Check API health',
        responses: {
          200: {
            description: 'API is running',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    pid: { type: 'integer' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/test/cpu-load': {
      get: {
        tags: ['System'],
        summary: 'Generate CPU load for CPU monitor testing',
        parameters: [{
          in: 'query',
          name: 'ms',
          required: false,
          schema: { type: 'integer', minimum: 1, maximum: 60000, default: 10000 },
        }],
        responses: { 200: { description: 'CPU load generation started' } },
      },
    },
    '/api/upload': {
      post: {
        tags: ['Upload'],
        summary: 'Upload and import insurance data',
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['file'],
                properties: { file: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
        responses: {
          201: { description: 'Data imported successfully', content: { 'application/json': { schema: { $ref: '#/components/schemas/UploadResult' } } } },
          400: { description: 'Missing or unsupported file', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
          500: { description: 'Import failed', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } } },
        },
      },
    },
    '/api/policies/search': {
      get: {
        tags: ['Policies'],
        summary: "Search policies by user's first name",
        parameters: [{ in: 'query', name: 'username', required: true, schema: { type: 'string' }, example: 'Tom' }],
        responses: {
          200: { description: 'Matching policies' },
          400: { description: 'Username is required' },
          404: { description: 'User not found' },
          500: { description: 'Server error' },
        },
      },
    },
    '/api/policies/by-user': {
      get: {
        tags: ['Policies'],
        summary: 'List policies grouped by user',
        responses: { 200: { description: 'Users and their policy totals' }, 500: { description: 'Server error' } },
      },
    },
    '/api/messages/schedule': {
      post: {
        tags: ['Messages'],
        summary: 'Schedule a message',
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ScheduledMessageRequest' } } },
        },
        responses: {
          201: { description: 'Message scheduled', content: { 'application/json': { schema: { $ref: '#/components/schemas/ScheduledMessageResponse' } } } },
          400: { description: 'Invalid or missing schedule fields' },
          500: { description: 'Server error' },
        },
      },
    },
    '/api/messages/schedule/{id}': {
      get: {
        tags: ['Messages'],
        summary: 'Get a scheduled message job',
        parameters: [{ in: 'path', name: 'id', required: true, schema: { type: 'string' } }],
        responses: { 200: { description: 'Scheduled message details' }, 400: { description: 'Invalid ID' }, 404: { description: 'Scheduled message not found' } },
      },
    },
    '/api/messages': {
      get: {
        tags: ['Messages'],
        summary: 'List inserted messages',
        responses: { 200: { description: 'Latest 100 inserted messages' }, 500: { description: 'Server error' } },
      },
    },
  },
  components: {
    schemas: {
      ErrorResponse: {
        type: 'object',
        properties: { message: { type: 'string' } },
      },
      UploadResult: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Data uploaded successfully' },
          inserted: { type: 'integer' },
          updated: { type: 'integer' },
          skipped: { type: 'integer' },
        },
      },
      ScheduledMessageRequest: {
        type: 'object',
        required: ['message', 'day', 'time'],
        properties: {
          message: { type: 'string', example: 'Hello' },
          day: { type: 'string', example: '2026-12-25', description: 'YYYY-MM-DD, DD-MM-YYYY, or weekday name' },
          time: { type: 'string', example: '10:30', description: 'HH:mm or hh:mm AM/PM' },
        },
      },
      ScheduledMessageResponse: {
        type: 'object',
        properties: {
          message: { type: 'string', example: 'Message scheduled' },
          id: { type: 'string' },
          runAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
};

module.exports = swaggerSpec;
