from datetime import date
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, Field, model_validator


class SubcontractItemRequest(BaseModel):
    schedule_phase_id: UUID | None = None
    budget_id: UUID | None = None
    budget_line_id: UUID | None = None
    confirm_zero_price: bool = False
    id: UUID | None = None
    product_id: UUID | None = None
    service_template_id: UUID | None = None
    description: str = Field(min_length=1, max_length=500)
    unit_of_measure: str = Field(min_length=1, max_length=20)
    quantity: Decimal = Field(gt=0, max_digits=20, decimal_places=8)
    material_unit_price: Decimal = Field(default=0, ge=0, max_digits=20, decimal_places=8)
    labor_unit_price: Decimal = Field(default=0, ge=0, max_digits=20, decimal_places=8)


class SubcontractRequest(BaseModel):
    payment_term_days: int | None = Field(default=None, ge=0, le=3650)
    code: str = Field(min_length=1, max_length=50)
    title: str = Field(min_length=1, max_length=255)
    supplier_person_id: UUID
    valid_from: date
    valid_to: date
    retention_rate: Decimal = Field(default=0, ge=0, le=100, decimal_places=4)
    escrow_rate: Decimal = Field(default=0, ge=0, le=100, decimal_places=4)
    escrow_due_date: date | None = None
    notes: str | None = Field(default=None, max_length=4000)
    pricing_mode: Literal["ITEMIZED", "GLOBAL", "MEASURED"] = "ITEMIZED"
    global_amount: Decimal | None = Field(default=None, gt=0, max_digits=14, decimal_places=2)
    items: list[SubcontractItemRequest] = Field(default_factory=list, max_length=990)

    @model_validator(mode="after")
    def validate_sheet(self):
        if self.valid_to < self.valid_from:
            raise ValueError("A vigência final não pode preceder a inicial.")
        if self.retention_rate + self.escrow_rate >= 100:
            raise ValueError("Retenção e caução precisam deixar saldo líquido positivo.")
        if self.escrow_rate and self.escrow_due_date is None:
            raise ValueError("Informe a data prevista de liberação da caução.")
        if self.pricing_mode in {"GLOBAL", "MEASURED"}:
            if self.global_amount is None:
                raise ValueError("Informe o valor total do contrato global.")
            if self.items:
                raise ValueError("O contrato por valor global não tem planilha de serviços.")
        elif not self.items:
            raise ValueError("Inclua ao menos um serviço na planilha do contrato.")
        ids = [item.id for item in self.items if item.id]
        if len(ids) != len(set(ids)):
            raise ValueError("Os itens do contrato não podem se repetir.")
        return self


class SubcontractReasonRequest(BaseModel):
    reason: str = Field(min_length=15, max_length=1000)


class SubcontractDirectBillRequest(BaseModel):
    payable_document_id: UUID
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)


class SubcontractDeductionRequest(BaseModel):
    direct_bill_id: UUID
    amount: Decimal = Field(gt=0, max_digits=14, decimal_places=2)


class SubcontractOrdersRequest(BaseModel):
    measurement_ids: list[UUID] = Field(min_length=1, max_length=1000)
