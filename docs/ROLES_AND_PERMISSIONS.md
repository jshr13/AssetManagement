# Roles and permissions

| Capability | Admin | Asset Manager | User |
|---|---:|---:|---:|
| View full inventory | Yes | Yes | No |
| View currently assigned assets | Yes | Yes | Own only |
| Create/edit/archive assets | Yes | Yes | No |
| Assign/transfer | Yes | Yes | No |
| Request own return | Yes | Yes | Yes |
| Review returns | Yes | Yes | No |
| Manage disposals | Yes | Yes | No |
| Change roles/activation | Yes | No | No |
| View operational audit | Yes | Yes | Assigned assets only |

Only Admin can call `admin_update_profile`. Users cannot update their role or
activation columns. Every lifecycle RPC re-derives the actor from `auth.uid()`.
