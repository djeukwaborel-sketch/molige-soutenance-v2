/**
 * EJS Layout System for Express
 * Views declare layout using: <%- layout('../layouts/admin') %>
 * The helper resolves the path relative to the view being rendered.
 */
const path = require('path');
const ejs = require('ejs');

module.exports = function layoutHelper(viewsDir) {
  return function (req, res, next) {
    const originalRender = res.render.bind(res);

    res.render = function (viewPath, options, callback) {
      if (typeof options === 'function') { callback = options; options = {}; }
      options = options || {};

      // Merge res.locals + options
      const locals = Object.assign({}, res.locals, options);

      // Track which layout the view wants (set via <%- layout('...') %>)
      let chosenLayout = null;
      locals.layout = function (layoutPath) {
        // Resolve layout path relative to the view's directory
        // viewPath could be "admin/dashboard", layout "../../layouts/admin"
        // We need to resolve relative to viewsDir
        const viewDir = path.dirname(path.join(viewsDir, viewPath + '.ejs'));
        const resolved = path.resolve(viewDir, layoutPath);
        // Make relative to viewsDir again for Express res.render
        chosenLayout = path.relative(viewsDir, resolved);
        return ''; // output nothing in the view
      };

      // Default layout
      const defaultLayout = locals._layout || 'layouts/main';
      delete locals._layout;

      // Render the child view first
      originalRender(viewPath, { ...locals }, function (err, body) {
        if (err) return callback ? callback(err) : next(err);

        // Use the layout chosen by the view, or default
        const layoutName = chosenLayout !== null ? chosenLayout : defaultLayout;

        // No layout: send body directly
        if (!layoutName) {
          return callback ? callback(null, body) : res.send(body);
        }

        // Render the layout with body injected
        const layoutLocals = Object.assign({}, locals, { body });
        delete layoutLocals.layout; // remove the layout fn

        originalRender(layoutName, { ...layoutLocals }, function (err2, html) {
          if (err2) return callback ? callback(err2) : next(err2);
          return callback ? callback(null, html) : res.send(html);
        });
      });
    };

    next();
  };
};
