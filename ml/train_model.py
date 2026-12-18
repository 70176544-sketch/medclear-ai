"""Backwards-compatible entrypoint delegating to ml/train.py."""

from train import main

if __name__ == "__main__":
    main()
