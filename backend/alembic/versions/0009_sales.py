"""Add sales, historical lines, and movement association."""

from typing import Union

import sqlalchemy as sa
from alembic import op

revision: str = "0009"
down_revision: Union[str, None] = "0008"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "sale",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.Column("total", sa.Float(), nullable=False),
        sa.Column("cost_total", sa.Float(), nullable=False),
    )
    op.create_index("ix_sale_created_at", "sale", ["created_at"])
    op.create_table(
        "sale_line",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("sale_id", sa.Integer(), sa.ForeignKey("sale.id"), nullable=False),
        sa.Column("product_id", sa.Integer(), sa.ForeignKey("product.id", ondelete="SET NULL"), nullable=True),
        sa.Column("product_name", sa.String(length=160), nullable=False),
        sa.Column("product_sku", sa.String(length=60), nullable=False),
        sa.Column("quantity", sa.Integer(), nullable=False),
        sa.Column("unit_price", sa.Float(), nullable=False),
        sa.Column("unit_cost", sa.Float(), nullable=False),
        sa.Column("line_total", sa.Float(), nullable=False),
        sa.Column("cost_total", sa.Float(), nullable=False),
        sa.CheckConstraint("quantity > 0", name="ck_sale_line_quantity_positive"),
    )
    op.create_index("ix_sale_line_sale_id", "sale_line", ["sale_id"])
    op.create_index("ix_sale_line_product_id", "sale_line", ["product_id"])
    op.add_column("inventory_movement", sa.Column("sale_id", sa.Integer(), nullable=True))
    op.create_foreign_key("fk_inventory_movement_sale_id_sale", "inventory_movement", "sale", ["sale_id"], ["id"])
    op.create_index("ix_inventory_movement_sale_id", "inventory_movement", ["sale_id"])


def downgrade() -> None:
    op.drop_index("ix_inventory_movement_sale_id", table_name="inventory_movement")
    op.drop_constraint("fk_inventory_movement_sale_id_sale", "inventory_movement", type_="foreignkey")
    op.drop_column("inventory_movement", "sale_id")
    op.drop_index("ix_sale_line_product_id", table_name="sale_line")
    op.drop_index("ix_sale_line_sale_id", table_name="sale_line")
    op.drop_table("sale_line")
    op.drop_index("ix_sale_created_at", table_name="sale")
    op.drop_table("sale")
