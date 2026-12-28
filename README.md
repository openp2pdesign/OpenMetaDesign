![OpenMetaDesign](public/logo/OMD_logo_large.png)

[![DOI](https://zenodo.org/badge/91899447.svg)](https://zenodo.org/badge/latestdoi/91899447)

OpenMetaDesign is a platform for the collaborative design and discussion of collaborative design processes: each project describes its process as activities, the flows between them and their contradictions, shown as a timeline and on a map, discussed and versioned.

A project opens on its timeline. The sidebar (a bar at the bottom on a phone) has the other views: Overview, Activities, Locations, Discussions, Flows, Contradictions, JSON Data and Versions.

It runs on **[OpenMetaPlatform](https://github.com/openp2pdesign/OpenMetaPlatform)**, which gives it accounts and roles, projects and their permissions, discussions, the version history and statistics, the chat, the layout and the Admin page. This repo is the OpenMetaDesign **product**: the folder the platform loads from its product slot, `app/imports/product/` (`product.json`, `both.js`, `server.js`, `client.js`, `brand.js`, `ui/`, `i18n/`, `public/`). It doesn't run on its own. Until December 2026 this repo held the whole app; the platform was split out with the full history, so the history before that is here and in OpenMetaPlatform.

## Run it

You need git and [Meteor](https://docs.meteor.com/about/install.html) 3.6.2. This clones the platform, installs OpenMetaDesign into it and starts it:

```
git clone --recurse-submodules https://github.com/openp2pdesign/OpenMetaPlatform.git
cd OpenMetaPlatform
bin/use-product https://github.com/openp2pdesign/OpenMetaDesign.git
cd app
meteor npm install
meteor run
```

Open [http://localhost:3000/](http://localhost:3000/) and sign up: the first account gets the admin role. Then, as admin, set the Google API key: OpenMetaDesign finds the coordinates of each activity's location (for the map) with Google's [Geocoding API](https://developers.google.com/maps/documentation/geocoding/get-api-key). Create a key with the Geocoding API enabled, paste it into *Google's Geocoding API Key* on the Admin page and save. Until a valid key is saved, saving an activity's location fails.

The product is a git clone in `OpenMetaPlatform/app/imports/product/`: work on OpenMetaDesign there, and commit and push it from there (`git -C app/imports/product status`). To install a release instead: `bin/use-product --ref <tag> https://github.com/openp2pdesign/OpenMetaDesign.git`.

### With Docker

```
git clone --recurse-submodules https://github.com/openp2pdesign/OpenMetaPlatform.git
cd OpenMetaPlatform
cp .env.example .env      # fill in the required values, and set:
                          #   PRODUCT_REPO=https://github.com/openp2pdesign/OpenMetaDesign.git
                          #   PRODUCT_REF=master   (or a release tag)
docker compose up -d --build
```

The image clones OpenMetaDesign at `PRODUCT_REF` when it is built. A server that ran OpenMetaDesign before the split keeps its containers and data with `APP_NAME=openmetadesign` in `.env`. Proxy, backups and updates: see [OpenMetaPlatform's README](https://github.com/openp2pdesign/OpenMetaPlatform#production-with-docker-compose).

## The product

`product.json` says which platform API it needs (`"platform": "0.5"`); the platform refuses to load it otherwise. The contract between the two is [docs/platform/PRODUCT-CONTRACT.md](https://github.com/openp2pdesign/OpenMetaPlatform/blob/master/docs/platform/PRODUCT-CONTRACT.md) in the platform repo. OpenMetaDesign's npm dependencies (`d3` v7, `leaflet`, `node-geocoder`) are in its own `package.json` and `package-lock.json`, installed by the platform in its product slot. Its code doesn't say in which folder it is: its imports are relative, and the address of its public files is one line in `paths.js`. Its CSS rules are under the class `omd` and its text keys start with `omd_`, checked by the platform's `bin/check-product`. Its colours, fonts (self-hosted in `public/fonts/`, OFL) and logos are in `tokens.json`, in the W3C Design Tokens format.

## Research

### Previous work
Menichinelli, M. (2015). Open Meta-Design: Tools for Designing Collaborative Processes. In D. Bihanic (Ed.), *Empowering Users through Design: Interdisciplinary Studies and Combined Approaches for Technological Products and Services* (pp. 193–212). New York, NY: Springer.

### Ontology/Platform design

Menichinelli, M., & Valsecchi, F. (2016). The meta-design of systems: how design, data and software enable the organizing of open, distributed, and collaborative processes. In *6th IFDP - Systems & Design: Beyond Processes and Thinking* (pp. 518–537). Valencia: Editorial Universitat Politècnica de València. [https://doi.org/10.4995/IFDP.2016.3301](https://doi.org/10.4995/IFDP.2016.3301)

Menichinelli, M. (2018). Service design and activity theory for the meta-design of collaborative design processes. In *ServDes2018. Service Design Proof of Concept, Proceedings of the ServDes.2018 Conference, 18-20 June, Milano, Italy* (pp. 994–1008). Linköping, Sweden: Linköping University Electronic Press, Linköpings universitet. Retrieved from [http://www.ep.liu.se/ecp/article.asp?issue=150&article=083&volume=#](http://www.ep.liu.se/ecp/article.asp?issue=150&article=083&volume=#)

### Ontology/Platform Research Study

See also the questionnaire, the Jupyter Notebooks and charts on [https://github.com/openp2pdesign/OpenMetaDesignResearchStudy](https://github.com/openp2pdesign/OpenMetaDesignResearchStudy)

Menichinelli, M. (2019). A Research through Design Framework from the Evaluation of a Meta-Design Platform for Open and Collaborative Design and Making Processes. *Proceedings of the Design Society: International Conference on Engineering Design, 1*(1), 21–30. [https://doi.org/10.1017/dsi.2019.5](https://doi.org/10.1017/dsi.2019.5)



## Citation

See `CITATION.cff`, or the DOI above (Zenodo, concept DOI [10.5281/zenodo.2530359](https://doi.org/10.5281/zenodo.2530359), which always points to the latest release).

## License

[AGPL-3.0](LICENSE)
