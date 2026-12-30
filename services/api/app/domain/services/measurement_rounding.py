from collections import defaultdict
from decimal import Decimal, ROUND_FLOOR, ROUND_HALF_UP, localcontext


CENT = Decimal("0.01")


def cents(value):
    return value.quantize(CENT, rounding=ROUND_HALF_UP)


def _distribute(values, total):
    result = {key: value.quantize(CENT, rounding=ROUND_FLOOR) for key, value in values.items()}
    missing = int((total - sum(result.values())) / CENT)
    order = sorted(values, key=lambda key: (result[key] - values[key], str(key)))
    if not 0 <= missing <= len(order):
        raise ValueError("Resíduo incompatível com o arredondamento dos itens.")
    for key in order[:missing]:
        result[key] += CENT
    return result


def allocate_bulletin(lines, total):
    with localcontext() as context:
        context.prec = 48
        phases = defaultdict(Decimal)
        services = defaultdict(lambda: defaultdict(Decimal))
        amounts = defaultdict(dict)
        for key, (phase, service, quantity, material, labor) in lines.items():
            if quantity <= 0 or material < 0 or labor < 0:
                raise ValueError("Confira a quantidade e os preços do boletim.")
            value = quantity * (material + labor)
            phases[phase] += value
            services[phase][service] += value
            amounts[phase, service][key] = value
        if total <= 0 or cents(sum(phases.values(), Decimal(0))) != total:
            raise ValueError("O total dos itens a preços completos difere do título.")
        result = {}
        for phase, subtotal in _distribute(phases, total).items():
            for service, cost in _distribute(services[phase], subtotal).items():
                for key, value in _distribute(amounts[phase, service], cost).items():
                    _, _, quantity, material, labor = lines[key]
                    split = _distribute({"material": quantity * material, "labor": quantity * labor}, value)
                    result[key] = (split["material"], split["labor"])
        return result
