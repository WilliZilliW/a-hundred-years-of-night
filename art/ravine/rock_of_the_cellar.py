"""Borrows two surfaces from the great cellar, for the one thing that can be seen from both sides."""

import pathlib

import kit


CELLAR = pathlib.Path(__file__).resolve().parent.parent / "cellar"


def _take(file, name, **names):
    """One function out of a script, without the room that the script builds."""
    import ast

    tree = ast.parse((CELLAR / file).read_text())
    found = [n for n in tree.body if isinstance(n, ast.FunctionDef) and n.name == name]
    space = {**vars(kit), "kit": kit, **names}
    exec(compile(ast.Module(found, []), file, "exec"), space)
    return space[name]


hewn = _take("rock.py", "hewn")
black_wood = _take("stones.py", "black_wood")
