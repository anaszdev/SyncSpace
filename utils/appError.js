class AppError extends Error {
  constructor(message, statusCode) {
    super(message); //We Have To Do That To The Original One
    this.statusCode = statusCode;
    //Ternary Operator: If Condition Is True Then Apply The First Argument. If Not Apply The Second
    this.status = `${this.statusCode}`.startsWith('4') ? 'fail' : 'error';
    this.isOprational = true;
    Error.captureStackTrace(this, this.constructor);
  }
}
module.exports = AppError;
