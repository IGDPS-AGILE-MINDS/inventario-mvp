# SynStor interface

## Direction

Operational inventory UI based on the provided SynStor prototype. Prioritize fast scanning of stock, expiration dates, availability, and movement history. Preserve existing workflows and API data; avoid decorative elements that compete with dense operational content.

## Visual tokens

- Canvas `#F4F6F8`; surfaces `#FFFFFF` and `#F8FAFC`; borders `#E2E8F0` and `#CBD5E1`.
- Petrol `#0B1F24` for the global header; emerald `#00876C` for primary actions and positive states; indigo `#3142C6` reserved for CPPM information in product detail.
- Text `#0F172A`, secondary `#475569`, muted `#64748B`.
- Positive `#0D7A5F`/`#E6F5F0`; warning `#92400E`/`#FEF3C7`; critical `#BE123C`/`#FFE4E6`; neutral `#475569`/`#F1F5F9`.
- Inter for interface text and Archivo for headings/brand. Radii 6/8/12px; content max-width 1320px; subtle offset panel shadow.

## Components and behavior

- Sticky petrol header with links only to implemented routes. On narrow screens the links scroll horizontally.
- White, lightly bordered content panels; compact tables with horizontal overflow; semantic badges include text as well as color.
- Keep existing form, loading, empty, error, confirmation, pagination, and retry behavior.
- The product list shows expiration; weighted average cost stays in product detail. Never render the technical setting key in user-facing copy.
- No mock data, authentication, sales, reports, or purchase-order workflows.
