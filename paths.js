// Where OMD's files of public/ are served: the only place that says it. If OMD
// moves to another folder, only this line changes. Its images take their
// address from here ({{omdAsset 'flow_label.svg'}} in the templates,
// ui/assets.js; asset('...') in the code), and so does its icon font
// (server.js). Not tokens.json (the text fonts, the logos) and brand.js (the
// logos, the favicons): the website reads them on their own, so they keep
// their addresses.
const PUBLIC = '/product/';

export const asset = file => PUBLIC + file;
