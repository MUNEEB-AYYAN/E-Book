/**
 * Standardised API response helpers.
 * Usage: res.json(ApiResponse.success(data, 'Created', 201))
 */
class ApiResponse {
  static success(data = {}, message = 'Success', statusCode = 200) {
    return { success: true, message, statusCode, ...data };
  }

  static error(message = 'Error', statusCode = 500, errors = null) {
    const response = { success: false, message, statusCode };
    if (errors) response.errors = errors;
    return response;
  }

  static paginated(data, items, pagination) {
    return {
      success: true,
      [data]: items,
      pagination: {
        page: pagination.page,
        limit: pagination.limit,
        total: pagination.total,
        pages: Math.ceil(pagination.total / pagination.limit),
        hasNext: pagination.page < Math.ceil(pagination.total / pagination.limit),
        hasPrev: pagination.page > 1,
      },
    };
  }
}

/**
 * Async wrapper — eliminates try/catch boilerplate in controllers.
 * Usage: router.get('/', asyncHandler(myController))
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

/**
 * Create a custom AppError with a status code.
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = { ApiResponse, asyncHandler, AppError };
