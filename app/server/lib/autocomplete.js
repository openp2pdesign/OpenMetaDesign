// Autocomplete searches, as mizzao:autocomplete built them (the package is gone,
// the chat @-mention uses the autocompleteUsernames method; these stay, unused):
// selector { <field>: { $regex, $options } } and options { limit, sort }.
// Only a search on the given field is accepted, the limit is capped and only
// the given fields are published: the client must not choose the selector or
// the fields (e.g. users' emails or services).
export const autocompleteCursor = function(collection, selector, options, field, fields) {
  var search = {};
  search[field] = {
    $regex: Match.Where(r => typeof r === 'string' && r.length <= 100),
    $options: Match.Optional(String)
  };
  check(selector, search);
  check(options, Match.Optional(Match.ObjectIncluding({ limit: Match.Optional(Match.Integer) })));
  var limit = Math.min(Math.max((options && options.limit) || 8, 1), 20);
  var query = {};
  query[field] = { $regex: selector[field].$regex, $options: 'i' };
  var sort = {};
  sort[field] = 1;
  return collection.find(query, { fields: fields, sort: sort, limit: limit });
};
