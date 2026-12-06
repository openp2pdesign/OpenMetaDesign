// Modal: shows a Blaze template as a Bootstrap modal, removed when hidden.
//   Modal.show(templateName, data, options)  options go to Bootstrap's $.fn.modal
//   Modal.hide(templateInstance?)            hides that modal, or the open one
//   Modal.allowMultiple = false              only one modal at a time
//
// This is the code of the Atmosphere package peppelg:bootstrap-3-modal 1.0.4
// (https://github.com/PeppeL-G/bootstrap-3-modal), kept in the app because
// that package requires Meteor's jquery package 1.x, which conflicts with
// Meteor 3's packages. Changes: Modal is set on the global object
// explicitly, and it calls .modal('show') (Bootstrap 5). Bootstrap's
// modal plugin comes from npm bootstrap (see
// bootstrap.js).
//
// Licence of the original code:
//
// The MIT License (MIT)
//
// Copyright (c) 2014 Peter Larsson-Green
//
// Permission is hereby granted, free of charge, to any person obtaining a copy
// of this software and associated documentation files (the "Software"), to deal
// in the Software without restriction, including without limitation the rights
// to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
// copies of the Software, and to permit persons to whom the Software is
// furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all
// copies or substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
// IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
// FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
// AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
// LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
// SOFTWARE.

var $soloModal = null; // Used when allowMultiple = false.

global.Modal = {

    allowMultiple: false,

    show: function(templateName, data, options) {
        if ($soloModal == null || this.allowMultiple) {
            var parentNode = document.body;
            var view = Blaze.renderWithData(Template[templateName], data, parentNode);
            var domRange = view._domrange; // TODO: Don't violate against the public API.
            var $modal = domRange.$('.modal');
            $modal.on('shown.bs.modal', function(event) {
                $modal.find('[autofocus]').focus();
            });
            $modal.on('hidden.bs.modal', function(event) {
                Blaze.remove(view);
                $soloModal = null;
            });
            $soloModal = $modal;
            // Bootstrap 5's $.fn.modal(options) only creates the modal
            // (Bootstrap 3 also showed it)
            $modal.modal(options ? options : {});
            $modal.modal('show');
        }
    },

    hide: function(/* optional */ template) {
        if (template instanceof Blaze.TemplateInstance) {
            template.$('.modal').modal('hide');
        } else if ($soloModal != null) {
            $soloModal.modal('hide');
        }
    }

};
