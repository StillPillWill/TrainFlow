"""Variable nodes for TrainFlow — get/set variables on the canvas."""


class VariableGetNode:
    """Read a variable's current value and output it."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "optional": {
                "variable_name": ("STRING", {"default": ""}),
            }
        }

    RETURN_TYPES = ("ANY",)
    RETURN_NAMES = ("value",)
    FUNCTION = "get_value"
    CATEGORY = "Variables"

    def get_value(self, variable_name=""):
        """Get a variable value from the execution context."""
        # Variables are resolved by the graph execution engine
        # This node returns None if no value is connected
        return (None,)


class VariableSetNode:
    """Write an input value into a named variable."""

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "value": ("ANY",),
            },
            "optional": {
                "variable_name": ("STRING", {"default": ""}),
            }
        }

    RETURN_TYPES = ("ANY",)
    RETURN_NAMES = ("value",)
    FUNCTION = "set_value"
    CATEGORY = "Variables"

    def set_value(self, value=None, variable_name=""):
        """Set a variable value in the execution context."""
        # Variables are stored by the graph execution engine
        return (value,)
