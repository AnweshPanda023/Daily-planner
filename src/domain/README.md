# Domain layer

Entities, value objects, business rules, and repository interfaces live here.

Phase 2 will add:

- `entities/`
- `repositories/`
- `value-objects/`

React components must not import infrastructure code. They talk to application use cases, which depend on these repository ports.
