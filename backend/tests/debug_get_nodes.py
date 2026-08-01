"""Debug: check what get_nodes actually returns."""
import asyncio
from trainflow.kernel import get_nodes

result = asyncio.run(get_nodes())
print(f"get_nodes() returned: {result}")
print(f"type: {type(result)}")
if result:
    print(f"first item type: {type(result[0])}")
    print(f"first item: {result[0]}")
