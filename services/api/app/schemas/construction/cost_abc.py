from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field


class MeasurementCostSelection(BaseModel):
    document_ids: list[UUID] = Field(max_length=500)
    origin_ids: list[UUID] = Field(max_length=500)


class MeasurementCostItem(BaseModel):
    measurement_id: UUID
    document_id: UUID | None
    product_id: UUID | None
    service_template_id: UUID | None
    description: str
    service_description: str
    amount: Decimal


class MeasurementCosts(BaseModel):
    items: list[MeasurementCostItem]
