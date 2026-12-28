// OpenMetaDesign's brand: the page title and description, the favicons and
// related head tags, and the logos of the navbar. The platform puts the head
// tags in every page (server/brand.js) and gives the rest to templates as
// {{brand.*}} (client/brand.js). The files are in public/, served at /product/.
// The website reads this file on its own, so it imports nothing. (The link of
// the icon font is not here: server.js adds it.)
export const brand = {
    name: 'OpenMetaDesign',
    // The mark, shown before the name and the title, attached to them: the
    // page title reads "÷÷÷Open Meta Design" (the same in tokens.json)
    mark: '÷÷÷',
    title: 'Open Meta Design',
    description: 'OpenMetaDesign',
    logo: {
        small: '/product/logo/OMD_logo_small.svg',
        large: '/product/logo/OMD_logo_large.svg'
    },
    // Head tags besides the title and description (favicons, manifest,
    // tile and theme colours), as HTML
    headTags: [
        '<link rel="apple-touch-icon" sizes="57x57" href="/product/logo/favicon/apple-icon-57x57.png">',
        '<link rel="apple-touch-icon" sizes="60x60" href="/product/logo/favicon/apple-icon-60x60.png">',
        '<link rel="apple-touch-icon" sizes="72x72" href="/product/logo/favicon/apple-icon-72x72.png">',
        '<link rel="apple-touch-icon" sizes="76x76" href="/product/logo/favicon/apple-icon-76x76.png">',
        '<link rel="apple-touch-icon" sizes="114x114" href="/product/logo/favicon/apple-icon-114x114.png">',
        '<link rel="apple-touch-icon" sizes="120x120" href="/product/logo/favicon/apple-icon-120x120.png">',
        '<link rel="apple-touch-icon" sizes="144x144" href="/product/logo/favicon/apple-icon-144x144.png">',
        '<link rel="apple-touch-icon" sizes="152x152" href="/product/logo/favicon/apple-icon-152x152.png">',
        '<link rel="apple-touch-icon" sizes="180x180" href="/product/logo/favicon/apple-icon-180x180.png">',
        '<link rel="icon" type="image/png" sizes="192x192"  href="/product/logo/favicon/android-icon-192x192.png">',
        '<link rel="icon" type="image/png" sizes="32x32" href="/product/logo/favicon/favicon-32x32.png">',
        '<link rel="icon" type="image/png" sizes="96x96" href="/product/logo/favicon/favicon-96x96.png">',
        '<link rel="icon" type="image/png" sizes="16x16" href="/product/logo/favicon/favicon-16x16.png">',
        '<link rel="manifest" href="/product/logo/favicon/manifest.json">',
        '<meta name="msapplication-TileColor" content="#ffffff">',
        '<meta name="msapplication-TileImage" content="/product/logo/favicon/ms-icon-144x144.png">',
        '<meta name="theme-color" content="#ffffff">'
    ]
};
