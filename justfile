# Short commands for coca-directory. Run `just` to list them.

set quiet

# list all commands
default:
    @just --list --unsorted

# validate data/people.json and the media manifest
check:
    node scripts/validate-data.mjs

# install the tracked git hooks
hooks:
    git config core.hooksPath .githooks
    echo "git hooks installed (core.hooksPath -> .githooks)"
