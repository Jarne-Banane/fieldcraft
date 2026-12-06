"""Fieldcraft / Open Building Atlas — Core Engineering Validation & Optimization Engine."""

from .loader import load_dataset
from .spans import (
    check_floor_joist,
    check_rafter,
    check_ceiling_joist,
    check_header,
    check_nds_beam,
    check_nds_beam_column,
)
from .wind_foundation import calc_wind_uplift
from .nesting import optimize_1d_cuts, optimize_2d_sheets
from .thermal_offgrid import calc_thermal_envelope, size_offgrid_systems, check_nec_voltage_drop
from .proof_runner import validate_project

__version__ = "1.0.0"
__all__ = [
    "load_dataset",
    "check_floor_joist",
    "check_rafter",
    "check_ceiling_joist",
    "check_header",
    "check_nds_beam",
    "check_nds_beam_column",
    "calc_wind_uplift",
    "optimize_1d_cuts",
    "optimize_2d_sheets",
    "calc_thermal_envelope",
    "size_offgrid_systems",
    "check_nec_voltage_drop",
    "validate_project",
]
