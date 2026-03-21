import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'finwise-agent',
      version: '1.0.0',
      description: 'AI-powered financial analysis agent',
    },
    servers: [{ url: 'http://localhost:3000' }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    paths: {
      '/api/auth/register': {
        post: {
          tags: ['Auth'],
          summary: 'Register new user',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['name', 'email', 'password'],
                  properties: {
                    name: { type: 'string', minLength: 2, example: 'John Doe' },
                    email: { type: 'string', format: 'email', example: 'john@example.com' },
                    password: { type: 'string', minLength: 6, example: 'secret123' },
                  },
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'User registered',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      user: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          name: { type: 'string' },
                          email: { type: 'string' },
                        },
                      },
                      token: { type: 'string' },
                    },
                  },
                },
              },
            },
            '409': { description: 'Email already registered' },
          },
        },
      },
      '/api/auth/login': {
        post: {
          tags: ['Auth'],
          summary: 'Login and get token',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['email', 'password'],
                  properties: {
                    email: { type: 'string', format: 'email', example: 'john@example.com' },
                    password: { type: 'string', example: 'secret123' },
                  },
                },
              },
            },
          },
          responses: {
            '200': {
              description: 'Login successful',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      user: {
                        type: 'object',
                        properties: {
                          id: { type: 'string' },
                          name: { type: 'string' },
                          email: { type: 'string' },
                        },
                      },
                      token: { type: 'string' },
                    },
                  },
                },
              },
            },
            '401': { description: 'Invalid credentials' },
          },
        },
      },
      '/api/upload': {
        post: {
          tags: ['Upload'],
          summary: 'Upload CSV file',
          security: [{ BearerAuth: [] }],
          requestBody: {
            required: true,
            content: {
              'multipart/form-data': {
                schema: {
                  type: 'object',
                  required: ['file', 'month', 'year'],
                  properties: {
                    file: { type: 'string', format: 'binary', description: 'CSV file (max 5MB)' },
                    month: { type: 'integer', minimum: 1, maximum: 12, example: 3 },
                    year: { type: 'integer', minimum: 2000, example: 2026 },
                  },
                },
              },
            },
          },
          responses: {
            '201': {
              description: 'Analysis created from CSV',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      month: { type: 'integer' },
                      year: { type: 'integer' },
                      status: { type: 'string', enum: ['PENDING'] },
                      totalIncome: { type: 'number' },
                      totalExpenses: { type: 'number' },
                      transactionCount: { type: 'integer' },
                    },
                  },
                },
              },
            },
            '400': { description: 'Invalid file or missing fields' },
            '401': { description: 'Unauthorized' },
            '409': { description: 'Analysis for this month/year already exists' },
          },
        },
      },
      '/api/analysis': {
        get: {
          tags: ['Analysis'],
          summary: 'List all analyses',
          security: [{ BearerAuth: [] }],
          responses: {
            '200': {
              description: 'Array of analyses',
              content: {
                'application/json': {
                  schema: {
                    type: 'array',
                    items: {
                      type: 'object',
                      properties: {
                        id: { type: 'string' },
                        month: { type: 'integer' },
                        year: { type: 'integer' },
                        status: { type: 'string' },
                        totalIncome: { type: 'number' },
                        totalExpenses: { type: 'number' },
                      },
                    },
                  },
                },
              },
            },
            '401': { description: 'Unauthorized' },
          },
        },
      },
      '/api/analysis/{analysisId}': {
        get: {
          tags: ['Analysis'],
          summary: 'Get analysis with transactions and insights',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'analysisId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Analysis with transactions and insights' },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Analysis not found' },
          },
        },
      },
      '/api/analysis/{analysisId}/run': {
        post: {
          tags: ['Analysis'],
          summary: 'Trigger AI analysis pipeline',
          description: 'Categorizes transactions, generates insights, and sets status to AWAITING_REVIEW',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'analysisId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '200': { description: 'Analysis with categorized transactions and insights' },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Analysis not found' },
          },
        },
      },
      '/api/analysis/{analysisId}/insights/{insightId}/review': {
        patch: {
          tags: ['Review'],
          summary: 'Review a single insight',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'analysisId', in: 'path', required: true, schema: { type: 'string' } },
            { name: 'insightId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['status'],
                  properties: {
                    status: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
                    humanFeedback: { type: 'string' },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Updated insight' },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Insight not found' },
          },
        },
      },
      '/api/analysis/{analysisId}/insights/bulk-review': {
        post: {
          tags: ['Review'],
          summary: 'Bulk review insights',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'analysisId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'array',
                  items: {
                    type: 'object',
                    required: ['insightId', 'status'],
                    properties: {
                      insightId: { type: 'string' },
                      status: { type: 'string', enum: ['APPROVED', 'REJECTED'] },
                      humanFeedback: { type: 'string' },
                    },
                  },
                },
              },
            },
          },
          responses: {
            '200': { description: 'Analysis with updated insights' },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Analysis not found' },
          },
        },
      },
      '/api/analysis/{analysisId}/report': {
        post: {
          tags: ['Report'],
          summary: 'Generate final report',
          description: 'All insights must be reviewed before generating a report',
          security: [{ BearerAuth: [] }],
          parameters: [
            { name: 'analysisId', in: 'path', required: true, schema: { type: 'string' } },
          ],
          responses: {
            '201': {
              description: 'Generated report',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      id: { type: 'string' },
                      analysisId: { type: 'string' },
                      summary: { type: 'string' },
                      topCategories: { type: 'array', items: { type: 'object' } },
                      totalIncome: { type: 'number' },
                      totalExpenses: { type: 'number' },
                      balance: { type: 'number' },
                      savingsRate: { type: 'number' },
                    },
                  },
                },
              },
            },
            '400': { description: 'Not all insights have been reviewed' },
            '401': { description: 'Unauthorized' },
            '404': { description: 'Analysis not found' },
          },
        },
      },
    },
  },
  apis: [],
};

export const swaggerSpec = swaggerJsdoc(options);
