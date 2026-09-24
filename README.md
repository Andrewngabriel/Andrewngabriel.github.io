# Local development

This website uses Jekyll 3.10 and the GitHub Pages dependency bundle.
Use Ruby 3.3.6, matching `.ruby-version` and `Gemfile`, with Bundler 4.0.6.

With RVM installed:

```bash
source "$HOME/.rvm/scripts/rvm"
rvm use 3.3.6
gem install bundler -v 4.0.6
bundle install
```

Start the website from this directory:

```bash
./bin/dev
```

Open http://127.0.0.1:4000. Pages rebuild and reload when source files change.
Restart the server after changing `_config.yml`. Press Ctrl+C to stop.
To use another port, run `./bin/dev --port 4001`.

The launcher activates the existing RVM Ruby for this process. With another
Ruby manager, activate Ruby 3.3.6 before running it.

Build without starting a server:

```bash
bundle exec jekyll build
```

Generated files are written to `_site/`, which is ignored by Git.
