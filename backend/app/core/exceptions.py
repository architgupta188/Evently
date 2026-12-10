class DomainError(Exception):
    """Base error for domain and business-rule failures."""


class ConflictError(DomainError):
    """Raised on duplicate unique keys or conflicting resource state."""


class AuthenticationError(DomainError):
    """Raised when credentials or tokens fail authentication."""


class AuthorizationError(DomainError):
    """Raised when an authenticated actor lacks required permissions."""


class NotFoundError(DomainError):
    """Raised when a requested entity does not exist."""


class BusinessRuleError(DomainError):
    """Raised when input violates domain invariants."""


class PayloadTooLargeError(DomainError):
    """Raised when an uploaded file exceeds size limits."""
