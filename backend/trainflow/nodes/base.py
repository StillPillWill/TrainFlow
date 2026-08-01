"""TrainFlow node base class — ComfyUI-style node definitions."""


class TrainFlowNode:
    """Base class for all TrainFlow nodes. Subclass and set class attributes."""

    NODE_NAME: str = ""
    CATEGORY: str = ""
    INPUT_TYPES: dict = {}
    RETURN_TYPES: tuple = ()
    RETURN_NAMES: tuple = ()
    FUNCTION: str = "run"
    REQUIRED_INPUTS: list = []

    @classmethod
    def get_input_types(cls) -> dict:
        return cls.INPUT_TYPES

    @classmethod
    def get_output_types(cls) -> tuple:
        return cls.RETURN_TYPES
