# Scoped UI guidance

When designing or implementing the avatar menu or its related account pages, read
`docs/account-ui.md` first and inspect the interactive examples in `ui-kit.html`.
Use its confirmed visual and interaction rules and the shared components in
`account-components.css` and `account-components.js`. Consult
`docs/account-ui-development.md` for implementation interfaces and file locations.

This UI guidance applies only to the avatar menu and the pages, dialogs, drawers,
and subpages listed in that document. Do not apply it to the rest of the product.

The user's latest explicit requirements take precedence. After implementing an
approved change to the shared standard, update the relevant documentation and
component example. Routine reuse of existing components does not require approval.
Keep example and production states consistent, test affected uses and responsive
layouts, and do not describe local demo actions as live services.

For handoff and deployment, read `HANDOFF.md`; preserve its fixed deployment section.
