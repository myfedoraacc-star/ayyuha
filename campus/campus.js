let wasm_bindgen = (function(exports) {
    let script_src;
    if (typeof document !== 'undefined' && document.currentScript !== null) {
        script_src = new URL(document.currentScript.src, location.href).toString();
    }

    class Campus {
        __destroy_into_raw() {
            const ptr = this.__wbg_ptr;
            this.__wbg_ptr = 0;
            CampusFinalization.unregister(this);
            return ptr;
        }
        free() {
            const ptr = this.__destroy_into_raw();
            wasm.__wbg_campus_free(ptr, 0);
        }
        /**
         * Record an answer. The stone moves when the page calls `reveal`.
         * @param {number} k
         * @param {boolean} right
         * @param {number} day
         * @returns {boolean}
         */
        answer(k, right, day) {
            const ret = wasm.campus_answer(this.__wbg_ptr, k, right, day);
            return ret !== 0;
        }
        /**
         * @param {number} k
         * @param {number} day
         * @returns {boolean}
         */
        can_open(k, day) {
            const ret = wasm.campus_can_open(this.__wbg_ptr, k, day);
            return ret !== 0;
        }
        /**
         * @param {number} k
         * @returns {boolean}
         */
        can_risk(k) {
            const ret = wasm.campus_can_risk(this.__wbg_ptr, k);
            return ret !== 0;
        }
        /**
         * Every card as "stone,state,day,risked,question", newest last.
         * @returns {any[]}
         */
        cards() {
            const ret = wasm.campus_cards(this.__wbg_ptr);
            var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
            return v1;
        }
        /**
         * How many of each stone you own.
         * @returns {Uint32Array}
         */
        counts() {
            const ret = wasm.campus_counts(this.__wbg_ptr);
            var v1 = getArrayU32FromWasm0(ret[0], ret[1]).slice();
            wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
            return v1;
        }
        /**
         * A lost fight cracks the stone won last. Returns its index, or -1 with nothing to lose.
         * @param {number} day
         * @returns {number}
         */
        crack(day) {
            const ret = wasm.campus_crack(this.__wbg_ptr, day);
            return ret;
        }
        /**
         * Rolls for a won fight, and for trying the game out in the preview.
         * @param {number} n
         */
        give(n) {
            wasm.campus_give(this.__wbg_ptr, n);
        }
        /**
         * @param {string} save
         */
        load(save) {
            const ptr0 = passStringToWasm0(save, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.campus_load(this.__wbg_ptr, ptr0, len0);
        }
        /**
         * Generator names for a level.
         * @param {number} level
         * @returns {any[]}
         */
        makers(level) {
            const ret = wasm.campus_makers(this.__wbg_ptr, level);
            var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
            return v1;
        }
        /**
         * `page` is the site's side: save(text, color), pick(stone, level) -> question id, deal(card), bag().
         * @param {HTMLElement} host
         * @param {string} save
         * @param {object} page
         */
        constructor(host, save, page) {
            const ptr0 = passStringToWasm0(save, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.campus_new(host, ptr0, len0, page);
            if (ret[2]) {
                throw takeFromExternrefTable0(ret[1]);
            }
            this.__wbg_ptr = ret[0];
            CampusFinalization.register(this, this.__wbg_ptr, this);
            return this;
        }
        /**
         * Stop drawing while a question covers the campus.
         */
        pause() {
            wasm.campus_pause(this.__wbg_ptr);
        }
        /**
         * A generated question as JSON, or nothing for an unknown name.
         * @param {string} name
         * @param {number} seed
         * @returns {string | undefined}
         */
        question(name, seed) {
            const val2 = +seed;
            const ptr0 = passStringToWasm0(name, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
            const len0 = WASM_VECTOR_LEN;
            const ret = wasm.campus_question(this.__wbg_ptr, ptr0, len0, val2);
            let v3;
            if (ret[0] !== 0) {
                v3 = getStringFromWasm0(ret[0], ret[1]);
                wasm.__wbindgen_free(ret[0], ret[1] * 1, 1);
            }
            return v3;
        }
        resume() {
            wasm.campus_resume(this.__wbg_ptr);
        }
        /**
         * Back to the campus after a question: 1 won, 2 cracked, 0 neither.
         * @param {number} how
         */
        reveal(how) {
            wasm.campus_reveal(this.__wbg_ptr, how);
        }
        /**
         * @param {number} k
         * @returns {boolean}
         */
        risk(k) {
            const ret = wasm.campus_risk(this.__wbg_ptr, k);
            return ret !== 0;
        }
        /**
         * @param {boolean} on
         */
        set_muted(on) {
            wasm.campus_set_muted(this.__wbg_ptr, on);
        }
        /**
         * "name|odds now|css colour|level" for each stone.
         * @returns {any[]}
         */
        stones() {
            const ret = wasm.campus_stones(this.__wbg_ptr);
            var v1 = getArrayJsValueFromWasm0(ret[0], ret[1]);
            wasm.__wbindgen_free(ret[0], ret[1] * 4, 4);
            return v1;
        }
        /**
         * `classes`: "0:0,1:1" (class:short). `missed`: "1:2" (finished week:missed classes).
         * @param {string} classes
         * @param {string} missed
         * @param {number} day
         */
        sync(classes, missed, day) {
            const val3 = +day;
            let ptr0, len0, ptr1, len1;
            try {
                ptr0 = passStringToWasm0(classes, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                len0 = WASM_VECTOR_LEN;
                ptr1 = passStringToWasm0(missed, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                len1 = WASM_VECTOR_LEN;
            } catch (e) {
                if (ptr1) { wasm.__wbindgen_free(ptr1, len1 * 1, 1); }
                if (ptr0) { wasm.__wbindgen_free(ptr0, len0 * 1, 1); }
                throw e;
            }
            wasm.campus_sync(this.__wbg_ptr, ptr0, len0, ptr1, len1, val3);
        }
        /**
         * Every unlock scene in turn, for the preview.
         */
        tour() {
            wasm.campus_tour(this.__wbg_ptr);
        }
    }
    if (Symbol.dispose) Campus.prototype[Symbol.dispose] = Campus.prototype.free;
    exports.Campus = Campus;

    class Museum {
        __destroy_into_raw() {
            const ptr = this.__wbg_ptr;
            this.__wbg_ptr = 0;
            MuseumFinalization.unregister(this);
            return ptr;
        }
        free() {
            const ptr = this.__destroy_into_raw();
            wasm.__wbg_museum_free(ptr, 0);
        }
        beaten() {
            wasm.museum_beaten(this.__wbg_ptr);
        }
        /**
         * @param {number | null} [k]
         */
        fight(k) {
            wasm.museum_fight(this.__wbg_ptr, isLikeNone(k) ? Number.MAX_SAFE_INTEGER : (k) >>> 0);
        }
        /**
         * @param {number} stone
         */
        hit(stone) {
            wasm.museum_hit(this.__wbg_ptr, stone);
        }
        /**
         * @param {HTMLElement} host
         */
        constructor(host) {
            const ret = wasm.museum_new(host);
            if (ret[2]) {
                throw takeFromExternrefTable0(ret[1]);
            }
            this.__wbg_ptr = ret[0];
            MuseumFinalization.register(this, this.__wbg_ptr, this);
            return this;
        }
        /**
         * The trap under a point of the picture (see `pick`), or -1.
         * @param {number} x
         * @param {number} y
         * @returns {number}
         */
        pick(x, y) {
            const ret = wasm.museum_pick(this.__wbg_ptr, x, y);
            return ret;
        }
        /**
         * 0 the doors, 1 to 6 the traps, 7 the far end.
         * @param {number} p
         */
        scroll(p) {
            wasm.museum_scroll(this.__wbg_ptr, p);
        }
        /**
         * Exhibit `k`: does it hold mistakes, and was it ever emptied.
         * @param {number} k
         * @param {boolean} full
         * @param {boolean} gold
         */
        set(k, full, gold) {
            wasm.museum_set(this.__wbg_ptr, k, full, gold);
        }
        start() {
            wasm.museum_start(this.__wbg_ptr);
        }
        strike() {
            wasm.museum_strike(this.__wbg_ptr);
        }
    }
    if (Symbol.dispose) Museum.prototype[Symbol.dispose] = Museum.prototype.free;
    exports.Museum = Museum;

    class Office {
        __destroy_into_raw() {
            const ptr = this.__wbg_ptr;
            this.__wbg_ptr = 0;
            OfficeFinalization.unregister(this);
            return ptr;
        }
        free() {
            const ptr = this.__destroy_into_raw();
            wasm.__wbg_office_free(ptr, 0);
        }
        /**
         * The accusation: right rings the photo, wrong shakes the board.
         * @param {number} who
         * @param {boolean} right
         */
        accuse(who, right) {
            wasm.office_accuse(this.__wbg_ptr, who, right);
        }
        /**
         * @param {boolean} on
         */
        board(on) {
            wasm.office_board(this.__wbg_ptr, on);
        }
        /**
         * @param {HTMLElement} host
         */
        constructor(host) {
            const ret = wasm.office_new(host);
            if (ret[2]) {
                throw takeFromExternrefTable0(ret[1]);
            }
            this.__wbg_ptr = ret[0];
            OfficeFinalization.register(this, this.__wbg_ptr, this);
            return this;
        }
        /**
         * Pin note `i` for person `who` (-1 for nobody), or take it down with `on` false. `fresh` makes it fly in.
         * @param {number} i
         * @param {boolean} on
         * @param {number} who
         * @param {boolean} sure
         * @param {boolean} fresh
         */
        note(i, on, who, sure, fresh) {
            wasm.office_note(this.__wbg_ptr, i, on, who, sure, fresh);
        }
        /**
         * The four people on the board, as twelve colour values from 0 to 1. Empty for no case.
         * @param {Float32Array | number[]} c
         */
        people(c) {
            const ptr0 = passArrayF32ToWasm0(c, wasm.__wbindgen_malloc);
            const len0 = WASM_VECTOR_LEN;
            wasm.office_people(this.__wbg_ptr, ptr0, len0);
        }
        /**
         * The stop under a point of the picture (-1 to 1), or -1.
         * @param {number} x
         * @param {number} y
         * @returns {number}
         */
        pick(x, y) {
            const ret = wasm.office_pick(this.__wbg_ptr, x, y);
            return ret;
        }
        /**
         * @param {number} p
         */
        scroll(p) {
            wasm.office_scroll(this.__wbg_ptr, p);
        }
        /**
         * How many upgrades are owned, cases closed, and whether a job is waiting. With `fresh`, the newest upgrade drops in.
         * @param {number} owned
         * @param {number} closed
         * @param {boolean} calls
         * @param {boolean} fresh
         */
        set(owned, closed, calls, fresh) {
            wasm.office_set(this.__wbg_ptr, owned, closed, calls, fresh);
        }
        start() {
            wasm.office_start(this.__wbg_ptr);
        }
    }
    if (Symbol.dispose) Office.prototype[Symbol.dispose] = Office.prototype.free;
    exports.Office = Office;
    function __wbg_get_imports() {
        const import0 = {
            __proto__: null,
            __wbg___wbindgen_boolean_get_7ad5fa40acd34b97: function(arg0) {
                const v = arg0;
                const ret = typeof(v) === 'boolean' ? v : undefined;
                return isLikeNone(ret) ? 0xFFFFFF : ret ? 1 : 0;
            },
            __wbg___wbindgen_debug_string_dc1dadd35b3e7e2d: function(arg0, arg1) {
                const ret = debugString(arg1);
                const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                const len1 = WASM_VECTOR_LEN;
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
            },
            __wbg___wbindgen_is_function_4c000aa02c8b9599: function(arg0) {
                const ret = typeof(arg0) === 'function';
                return ret;
            },
            __wbg___wbindgen_is_undefined_d7900680c4b516fa: function(arg0) {
                const ret = arg0 === undefined;
                return ret;
            },
            __wbg___wbindgen_number_get_b43464d9a51bf96f: function(arg0, arg1) {
                const obj = arg1;
                const ret = typeof(obj) === 'number' ? obj : undefined;
                getDataViewMemory0().setFloat64((arg0 >>> 0) + 8 * 1, isLikeNone(ret) ? 0 : ret, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, !isLikeNone(ret), true);
            },
            __wbg___wbindgen_string_get_79aced79d7fa0b56: function(arg0, arg1) {
                const obj = arg1;
                const ret = typeof(obj) === 'string' ? obj : undefined;
                var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                var len1 = WASM_VECTOR_LEN;
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
            },
            __wbg___wbindgen_throw_a69a1cfc42edeaa0: function(arg0, arg1) {
                throw new Error(getStringFromWasm0(arg0, arg1));
            },
            __wbg__wbg_cb_unref_9baf4a35d4541521: function(arg0) {
                arg0._wbg_cb_unref();
            },
            __wbg_activeTexture_5a374be44c2d9f31: function(arg0, arg1) {
                arg0.activeTexture(arg1 >>> 0);
            },
            __wbg_addEventListener_a409fe8fd88372b4: function() { return handleError(function (arg0, arg1, arg2, arg3) {
                arg0.addEventListener(getStringFromWasm0(arg1, arg2), arg3);
            }, arguments); },
            __wbg_apply_f09069e68215f397: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = arg0.apply(arg1, arg2);
                return ret;
            }, arguments); },
            __wbg_attachShader_d664ca32e5767d3b: function(arg0, arg1, arg2) {
                arg0.attachShader(arg1, arg2);
            },
            __wbg_bindBuffer_b51c82e7fb625d05: function(arg0, arg1, arg2) {
                arg0.bindBuffer(arg1 >>> 0, arg2);
            },
            __wbg_bindFramebuffer_a274a04c15ec88b2: function(arg0, arg1, arg2) {
                arg0.bindFramebuffer(arg1 >>> 0, arg2);
            },
            __wbg_bindRenderbuffer_b193fa52b4f87e25: function(arg0, arg1, arg2) {
                arg0.bindRenderbuffer(arg1 >>> 0, arg2);
            },
            __wbg_bindTexture_c7bcb67dd6757d30: function(arg0, arg1, arg2) {
                arg0.bindTexture(arg1 >>> 0, arg2);
            },
            __wbg_bindVertexArray_b2c1ec1266e95520: function(arg0, arg1) {
                arg0.bindVertexArray(arg1);
            },
            __wbg_blendFunc_28c8e92fbdf0e4d6: function(arg0, arg1, arg2) {
                arg0.blendFunc(arg1 >>> 0, arg2 >>> 0);
            },
            __wbg_blitFramebuffer_b47ee13bb7baf658: function(arg0, arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8, arg9, arg10) {
                arg0.blitFramebuffer(arg1, arg2, arg3, arg4, arg5, arg6, arg7, arg8, arg9 >>> 0, arg10 >>> 0);
            },
            __wbg_bufferData_95ae6348af061a5e: function(arg0, arg1, arg2, arg3, arg4) {
                arg0.bufferData(arg1 >>> 0, getArrayU8FromWasm0(arg2, arg3), arg4 >>> 0);
            },
            __wbg_clear_f2750d092fda23e3: function(arg0, arg1) {
                arg0.clear(arg1 >>> 0);
            },
            __wbg_clientHeight_c63071c58c9ad0ca: function(arg0) {
                const ret = arg0.clientHeight;
                return ret;
            },
            __wbg_clientWidth_0b6562f8045cb810: function(arg0) {
                const ret = arg0.clientWidth;
                return ret;
            },
            __wbg_clientX_a6e74fd1a6c6b8f3: function(arg0) {
                const ret = arg0.clientX;
                return ret;
            },
            __wbg_clientY_8a27eba3bc2fbdc5: function(arg0) {
                const ret = arg0.clientY;
                return ret;
            },
            __wbg_closest_99f74b376cf8bcbf: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = arg0.closest(getStringFromWasm0(arg1, arg2));
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            }, arguments); },
            __wbg_compileShader_b73d1bf649ec5e44: function(arg0, arg1) {
                arg0.compileShader(arg1);
            },
            __wbg_createBuffer_70bad89f58b03535: function(arg0) {
                const ret = arg0.createBuffer();
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_createFramebuffer_14fda6a4927dde7d: function(arg0) {
                const ret = arg0.createFramebuffer();
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_createProgram_88135b6e969c1b6d: function(arg0) {
                const ret = arg0.createProgram();
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_createRenderbuffer_04e3fbffb3c7d111: function(arg0) {
                const ret = arg0.createRenderbuffer();
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_createShader_ccb0c4c8352e4f9d: function(arg0, arg1) {
                const ret = arg0.createShader(arg1 >>> 0);
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_createTexture_a82012211e6722a2: function(arg0) {
                const ret = arg0.createTexture();
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_createVertexArray_36b17e449336b46c: function(arg0) {
                const ret = arg0.createVertexArray();
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_crypto_fb34a00cbde8f1b3: function() { return handleError(function (arg0) {
                const ret = arg0.crypto;
                return ret;
            }, arguments); },
            __wbg_cullFace_b68e4df62b5753d9: function(arg0, arg1) {
                arg0.cullFace(arg1 >>> 0);
            },
            __wbg_deleteFramebuffer_5c2a46e60bfdcd25: function(arg0, arg1) {
                arg0.deleteFramebuffer(arg1);
            },
            __wbg_deleteRenderbuffer_dbe8e2e5fa374c34: function(arg0, arg1) {
                arg0.deleteRenderbuffer(arg1);
            },
            __wbg_deleteTexture_79bce92e2466840b: function(arg0, arg1) {
                arg0.deleteTexture(arg1);
            },
            __wbg_depthFunc_ec60a944eb0175ac: function(arg0, arg1) {
                arg0.depthFunc(arg1 >>> 0);
            },
            __wbg_depthMask_5abd7cab95855689: function(arg0, arg1) {
                arg0.depthMask(arg1 !== 0);
            },
            __wbg_devicePixelRatio_96d662ff77b2c4ba: function(arg0) {
                const ret = arg0.devicePixelRatio;
                return ret;
            },
            __wbg_disable_cb3792586052c86d: function(arg0, arg1) {
                arg0.disable(arg1 >>> 0);
            },
            __wbg_document_57ebcbd4f26217d1: function(arg0) {
                const ret = arg0.document;
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_drawArraysInstanced_2eb432f6670e06cf: function(arg0, arg1, arg2, arg3, arg4) {
                arg0.drawArraysInstanced(arg1 >>> 0, arg2, arg3, arg4);
            },
            __wbg_drawArrays_a84b9461c60b5d98: function(arg0, arg1, arg2, arg3) {
                arg0.drawArrays(arg1 >>> 0, arg2, arg3);
            },
            __wbg_drawBuffers_e9ed57c3e39025d2: function(arg0, arg1) {
                arg0.drawBuffers(arg1);
            },
            __wbg_enableVertexAttribArray_e34bae2097ed397a: function(arg0, arg1) {
                arg0.enableVertexAttribArray(arg1 >>> 0);
            },
            __wbg_enable_e1aec59ca459898a: function(arg0, arg1) {
                arg0.enable(arg1 >>> 0);
            },
            __wbg_focus_47bc399552d77bfa: function() { return handleError(function (arg0) {
                arg0.focus();
            }, arguments); },
            __wbg_framebufferRenderbuffer_a2ea40f8952d9ddf: function(arg0, arg1, arg2, arg3, arg4) {
                arg0.framebufferRenderbuffer(arg1 >>> 0, arg2 >>> 0, arg3 >>> 0, arg4);
            },
            __wbg_framebufferTexture2D_e77f17c26e1b0e4f: function(arg0, arg1, arg2, arg3, arg4, arg5) {
                arg0.framebufferTexture2D(arg1 >>> 0, arg2 >>> 0, arg3 >>> 0, arg4, arg5);
            },
            __wbg_getAttribute_66d8b86d3b6ebf88: function(arg0, arg1, arg2, arg3) {
                const ret = arg1.getAttribute(getStringFromWasm0(arg2, arg3));
                var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                var len1 = WASM_VECTOR_LEN;
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
            },
            __wbg_getContext_b61524f06960a3e2: function() { return handleError(function (arg0, arg1, arg2, arg3) {
                const ret = arg0.getContext(getStringFromWasm0(arg1, arg2), arg3);
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            }, arguments); },
            __wbg_getElementById_cc0e282340877abe: function(arg0, arg1, arg2) {
                const ret = arg0.getElementById(getStringFromWasm0(arg1, arg2));
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_getExtension_e97819bd35631604: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = arg0.getExtension(getStringFromWasm0(arg1, arg2));
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            }, arguments); },
            __wbg_getParameter_bc948312ab5eea50: function() { return handleError(function (arg0, arg1) {
                const ret = arg0.getParameter(arg1 >>> 0);
                return ret;
            }, arguments); },
            __wbg_getProgramInfoLog_5f225b8988511b37: function(arg0, arg1, arg2) {
                const ret = arg1.getProgramInfoLog(arg2);
                var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                var len1 = WASM_VECTOR_LEN;
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
            },
            __wbg_getProgramParameter_f05549e8200b530e: function(arg0, arg1, arg2) {
                const ret = arg0.getProgramParameter(arg1, arg2 >>> 0);
                return ret;
            },
            __wbg_getRandomValues_7709a82e7d398528: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = arg0.getRandomValues(getArrayU8FromWasm0(arg1, arg2));
                return ret;
            }, arguments); },
            __wbg_getShaderInfoLog_5c19f55e3dc63d2e: function(arg0, arg1, arg2) {
                const ret = arg1.getShaderInfoLog(arg2);
                var ptr1 = isLikeNone(ret) ? 0 : passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                var len1 = WASM_VECTOR_LEN;
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
            },
            __wbg_getShaderParameter_8bf6962996775aef: function(arg0, arg1, arg2) {
                const ret = arg0.getShaderParameter(arg1, arg2 >>> 0);
                return ret;
            },
            __wbg_getUniformLocation_5ee7b5188e84ed45: function(arg0, arg1, arg2, arg3) {
                const ret = arg0.getUniformLocation(arg1, getStringFromWasm0(arg2, arg3));
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_get_f60da4b03334108f: function() { return handleError(function (arg0, arg1) {
                const ret = Reflect.get(arg0, arg1);
                return ret;
            }, arguments); },
            __wbg_hidden_35627356eb501d82: function(arg0) {
                const ret = arg0.hidden;
                return ret;
            },
            __wbg_id_8140ed1899b54381: function(arg0, arg1) {
                const ret = arg1.id;
                const ptr1 = passStringToWasm0(ret, wasm.__wbindgen_malloc, wasm.__wbindgen_realloc);
                const len1 = WASM_VECTOR_LEN;
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 1, len1, true);
                getDataViewMemory0().setInt32((arg0 >>> 0) + 4 * 0, ptr1, true);
            },
            __wbg_instanceof_Element_a774e428da2f8974: function(arg0) {
                let result;
                try {
                    result = arg0 instanceof Element;
                } catch (_) {
                    result = false;
                }
                const ret = result;
                return ret;
            },
            __wbg_instanceof_HtmlCanvasElement_fd1ff43a22265e2f: function(arg0) {
                let result;
                try {
                    result = arg0 instanceof HTMLCanvasElement;
                } catch (_) {
                    result = false;
                }
                const ret = result;
                return ret;
            },
            __wbg_instanceof_WebGl2RenderingContext_039f60361c880096: function(arg0) {
                let result;
                try {
                    result = arg0 instanceof WebGL2RenderingContext;
                } catch (_) {
                    result = false;
                }
                const ret = result;
                return ret;
            },
            __wbg_instanceof_Window_e13d1aa68bf947d7: function(arg0) {
                let result;
                try {
                    result = arg0 instanceof Window;
                } catch (_) {
                    result = false;
                }
                const ret = result;
                return ret;
            },
            __wbg_isConnected_8dbcae0e92dec4f9: function(arg0) {
                const ret = arg0.isConnected;
                return ret;
            },
            __wbg_isContextLost_7a81cefdb678e7bb: function(arg0) {
                const ret = arg0.isContextLost();
                return ret;
            },
            __wbg_linkProgram_baec66a5bb081107: function(arg0, arg1) {
                arg0.linkProgram(arg1);
            },
            __wbg_matchMedia_da469039210a3bc8: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = arg0.matchMedia(getStringFromWasm0(arg1, arg2));
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            }, arguments); },
            __wbg_matches_8bcc1388bf3e63ba: function(arg0) {
                const ret = arg0.matches;
                return ret;
            },
            __wbg_new_6c8302ee24a11b7b: function() {
                const ret = new Object();
                return ret;
            },
            __wbg_new_faf1c9a2329cf89c: function() {
                const ret = new Array();
                return ret;
            },
            __wbg_of_298433cef350a21f: function(arg0) {
                const ret = Array.of(arg0);
                return ret;
            },
            __wbg_polygonOffset_dc8f33b7653ea718: function(arg0, arg1, arg2) {
                arg0.polygonOffset(arg1, arg2);
            },
            __wbg_push_21a3ecbc3ed077b5: function(arg0, arg1) {
                const ret = arg0.push(arg1);
                return ret;
            },
            __wbg_querySelector_1bb510490c275978: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = arg0.querySelector(getStringFromWasm0(arg1, arg2));
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            }, arguments); },
            __wbg_random_1dc2190386c510d2: function() {
                const ret = Math.random();
                return ret;
            },
            __wbg_readBuffer_0b878c34d4a6b0f5: function(arg0, arg1) {
                arg0.readBuffer(arg1 >>> 0);
            },
            __wbg_renderbufferStorageMultisample_b8b8a2ff6f7558bf: function(arg0, arg1, arg2, arg3, arg4, arg5) {
                arg0.renderbufferStorageMultisample(arg1 >>> 0, arg2, arg3 >>> 0, arg4, arg5);
            },
            __wbg_requestAnimationFrame_91cb0d2a59e36d09: function() { return handleError(function (arg0, arg1) {
                const ret = arg0.requestAnimationFrame(arg1);
                return ret;
            }, arguments); },
            __wbg_set_3912bdb7f7ef34c4: function() { return handleError(function (arg0, arg1, arg2) {
                const ret = Reflect.set(arg0, arg1, arg2);
                return ret;
            }, arguments); },
            __wbg_set_height_403ab6eba9e57b09: function(arg0, arg1) {
                arg0.height = arg1 >>> 0;
            },
            __wbg_set_innerHTML_2533bf7f0af082d9: function(arg0, arg1, arg2) {
                arg0.innerHTML = getStringFromWasm0(arg1, arg2);
            },
            __wbg_set_width_70125204d7bba716: function(arg0, arg1) {
                arg0.width = arg1 >>> 0;
            },
            __wbg_shaderSource_c022bd58fe9e4a53: function(arg0, arg1, arg2, arg3) {
                arg0.shaderSource(arg1, getStringFromWasm0(arg2, arg3));
            },
            __wbg_static_accessor_GLOBAL_5b59c807dad946c8: function() {
                const ret = typeof global === 'undefined' ? undefined : global;
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_static_accessor_GLOBAL_THIS_50347cf7bb427660: function() {
                const ret = typeof globalThis === 'undefined' ? undefined : globalThis;
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_static_accessor_SELF_88fdba72e177fcf4: function() {
                const ret = typeof self === 'undefined' ? undefined : self;
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_static_accessor_WINDOW_7cd050778d82f47e: function() {
                const ret = typeof window === 'undefined' ? undefined : window;
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_target_433ee26da44f4cd2: function(arg0) {
                const ret = arg0.target;
                return isLikeNone(ret) ? 0 : addToExternrefTable0(ret);
            },
            __wbg_texParameteri_bd714bc882f610bd: function(arg0, arg1, arg2, arg3) {
                arg0.texParameteri(arg1 >>> 0, arg2 >>> 0, arg3);
            },
            __wbg_texStorage2D_f7e9f00516277dfb: function(arg0, arg1, arg2, arg3, arg4, arg5) {
                arg0.texStorage2D(arg1 >>> 0, arg2, arg3 >>> 0, arg4, arg5);
            },
            __wbg_toggleAttribute_8681c257ccbc49c8: function() { return handleError(function (arg0, arg1, arg2, arg3) {
                const ret = arg0.toggleAttribute(getStringFromWasm0(arg1, arg2), arg3 !== 0);
                return ret;
            }, arguments); },
            __wbg_uniform1f_818a0bc19210ac99: function(arg0, arg1, arg2) {
                arg0.uniform1f(arg1, arg2);
            },
            __wbg_uniform1i_a7a2db6fcaf4dbca: function(arg0, arg1, arg2) {
                arg0.uniform1i(arg1, arg2);
            },
            __wbg_uniform2f_951c8f0c0ea3b3ee: function(arg0, arg1, arg2, arg3) {
                arg0.uniform2f(arg1, arg2, arg3);
            },
            __wbg_uniform3f_f7b1639e6d351c4d: function(arg0, arg1, arg2, arg3, arg4) {
                arg0.uniform3f(arg1, arg2, arg3, arg4);
            },
            __wbg_uniformMatrix4fv_e13d6aa176330460: function(arg0, arg1, arg2, arg3, arg4) {
                arg0.uniformMatrix4fv(arg1, arg2 !== 0, getArrayF32FromWasm0(arg3, arg4));
            },
            __wbg_useProgram_dc2cd4f3e981b320: function(arg0, arg1) {
                arg0.useProgram(arg1);
            },
            __wbg_vertexAttribPointer_5d0ba29af798f64f: function(arg0, arg1, arg2, arg3, arg4, arg5, arg6) {
                arg0.vertexAttribPointer(arg1 >>> 0, arg2, arg3 >>> 0, arg4 !== 0, arg5, arg6);
            },
            __wbg_viewport_ecbea0c22578981d: function(arg0, arg1, arg2, arg3, arg4) {
                arg0.viewport(arg1, arg2, arg3, arg4);
            },
            __wbg_warn_b8469fd5392f0cf5: function(arg0) {
                console.warn(arg0);
            },
            __wbindgen_generic_0000000000000001: function(arg0, arg1) {
                // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [F64], shim_idx: 10, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
                const ret = makeMutClosure(arg0, arg1, wasm_bindgen_5e126738cf968927___convert__closures_____invoke___f64______true_);
                return ret;
            },
            __wbindgen_generic_0000000000000002: function(arg0, arg1) {
                // Cast intrinsic for `Closure(Closure { owned: true, function: Function { arguments: [NamedExternref("Event")], shim_idx: 9, ret: Unit, inner_ret: Some(Unit) }, mutable: true }) -> Externref`.
                const ret = makeMutClosure(arg0, arg1, wasm_bindgen_5e126738cf968927___convert__closures_____invoke___web_sys_5e803fc2cdece4c2___features__gen_Event__Event______true_);
                return ret;
            },
            __wbindgen_generic_0000000000000003: function(arg0) {
                // Cast intrinsic for `F64 -> Externref`.
                const ret = arg0;
                return ret;
            },
            __wbindgen_generic_0000000000000004: function(arg0, arg1) {
                // Cast intrinsic for `Ref(String) -> Externref`.
                const ret = getStringFromWasm0(arg0, arg1);
                return ret;
            },
            __wbindgen_init_externref_table: function() {
                const table = wasm.__wbindgen_externrefs;
                table.set(0, undefined);
                table.set(1024, undefined);
                table.set(1025, null);
                table.set(1026, true);
                table.set(1027, false);
            },
        };
        return {
            __proto__: null,
            "./campus_bg.js": import0,
        };
    }

    function wasm_bindgen_5e126738cf968927___convert__closures_____invoke___web_sys_5e803fc2cdece4c2___features__gen_Event__Event______true_(arg0, arg1, arg2) {
        wasm.wasm_bindgen_5e126738cf968927___convert__closures_____invoke___web_sys_5e803fc2cdece4c2___features__gen_Event__Event______true_(arg0, arg1, arg2);
    }

    function wasm_bindgen_5e126738cf968927___convert__closures_____invoke___f64______true_(arg0, arg1, arg2) {
        wasm.wasm_bindgen_5e126738cf968927___convert__closures_____invoke___f64______true_(arg0, arg1, arg2);
    }

    const CampusFinalization = (typeof FinalizationRegistry === 'undefined')
        ? { register: () => {}, unregister: () => {} }
        : new FinalizationRegistry(ptr => wasm.__wbg_campus_free(ptr, 1));
    const MuseumFinalization = (typeof FinalizationRegistry === 'undefined')
        ? { register: () => {}, unregister: () => {} }
        : new FinalizationRegistry(ptr => wasm.__wbg_museum_free(ptr, 1));
    const OfficeFinalization = (typeof FinalizationRegistry === 'undefined')
        ? { register: () => {}, unregister: () => {} }
        : new FinalizationRegistry(ptr => wasm.__wbg_office_free(ptr, 1));

    function addToExternrefTable0(obj) {
        const idx = wasm.__externref_table_alloc();
        wasm.__wbindgen_externrefs.set(idx, obj);
        return idx;
    }

    const CLOSURE_DTORS = (typeof FinalizationRegistry === 'undefined')
        ? { register: () => {}, unregister: () => {} }
        : new FinalizationRegistry(state => wasm.__wbindgen_destroy_closure(state.a, state.b));

    function debugString(val) {
        switch (typeof val) {
            // primitive types
            case 'number':
            case 'boolean':
            case 'undefined':
            return `${val}`;
            case 'string':
            return JSON.stringify(val);
            case 'bigint':
            return `${val}n`;
            case 'symbol':
            return val.description !== undefined
                ? `Symbol(${val.description})`
                : 'Symbol';
            case 'function':
            return typeof val.name === 'string' && val.name !== ''
                ? `Function(${val.name})`
                : 'Function';
            case 'object': {
                if (val === null) {
                    return 'null';
                }
                // objects
                if (Array.isArray(val)) {
                    return '[' + Array.from(val, debugString).join(', ') + ']';
                }
                // errors
                if (val instanceof Error) {
                    return `${val.name}: ${val.message}\n${val.stack}`;
                }

                const toStringOutput = toString.call(val);
                // Test for built-in
                const className = /\[object ([^\]]+)\]/.exec(toStringOutput)?.[1];

                // Failed to match the standard '[object ClassName]'
                if (className === undefined) {
                    return toStringOutput;
                }
                if (className === 'Object') {
                    // we're a user defined class or Object
                    // JSON.stringify avoids problems with cycles, and is generally much
                    // easier than looping through ownProperties of `val`.
                    try {
                        return 'Object(' + JSON.stringify(val) + ')';
                    } catch (_) {
                        return 'Object';
                    }
                }
                // TODO we could test for more things here, like `Set`s and `Map`s.
                return className;
            }
            // Per MDN: 'This list of values is exhaustive.'
            // https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Operators/typeof#description
        }
    }

    function getArrayF32FromWasm0(ptr, len) {
        ptr = ptr >>> 0;
        return getFloat32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
    }

    function getArrayJsValueFromWasm0(ptr, len) {
        ptr = ptr >>> 0;
        const mem = getDataViewMemory0();
        const result = [];
        for (let i = ptr; i < ptr + 4 * len; i += 4) {
            result.push(wasm.__wbindgen_externrefs.get(mem.getUint32(i, true)));
        }
        wasm.__externref_drop_slice(ptr, len);
        return result;
    }

    function getArrayU32FromWasm0(ptr, len) {
        ptr = ptr >>> 0;
        return getUint32ArrayMemory0().subarray(ptr / 4, ptr / 4 + len);
    }

    function getArrayU8FromWasm0(ptr, len) {
        ptr = ptr >>> 0;
        return getUint8ArrayMemory0().subarray(ptr / 1, ptr / 1 + len);
    }

    let cachedDataViewMemory0 = null;
    function getDataViewMemory0() {
        if (cachedDataViewMemory0 === null || cachedDataViewMemory0.buffer.detached === true || (cachedDataViewMemory0.buffer.detached === undefined && cachedDataViewMemory0.buffer !== wasm.memory.buffer)) {
            cachedDataViewMemory0 = new DataView(wasm.memory.buffer);
        }
        return cachedDataViewMemory0;
    }

    let cachedFloat32ArrayMemory0 = null;
    function getFloat32ArrayMemory0() {
        if (cachedFloat32ArrayMemory0 === null || cachedFloat32ArrayMemory0.byteLength === 0) {
            cachedFloat32ArrayMemory0 = new Float32Array(wasm.memory.buffer);
        }
        return cachedFloat32ArrayMemory0;
    }

    function getStringFromWasm0(ptr, len) {
        ptr = ptr >>> 0;
        if (len <= 12) {
            const mem = getUint8ArrayMemory0();
            const end = ptr + len;
            let str = '';
            let i = ptr;
            for (; i + 4 <= end; i += 4) {
                const a = mem[i], b = mem[i + 1], c = mem[i + 2], d = mem[i + 3];
                if ((a | b | c | d) > 0x7F) break;
                str += String.fromCharCode(a, b, c, d);
            }
            for (; i < end; i++) {
                if (mem[i] > 0x7F) break;
                str += String.fromCharCode(mem[i]);
            }
            if (i === end) return str;
        }
        return decodeText(getUint8ArrayMemory0().subarray(ptr, ptr + len));
    }

    let cachedUint32ArrayMemory0 = null;
    function getUint32ArrayMemory0() {
        if (cachedUint32ArrayMemory0 === null || cachedUint32ArrayMemory0.byteLength === 0) {
            cachedUint32ArrayMemory0 = new Uint32Array(wasm.memory.buffer);
        }
        return cachedUint32ArrayMemory0;
    }

    let cachedUint8ArrayMemory0 = null;
    function getUint8ArrayMemory0() {
        if (cachedUint8ArrayMemory0 === null || cachedUint8ArrayMemory0.byteLength === 0) {
            cachedUint8ArrayMemory0 = new Uint8Array(wasm.memory.buffer);
        }
        return cachedUint8ArrayMemory0;
    }

    function handleError(f, args) {
        try {
            return f.apply(this, args);
        } catch (e) {
            const idx = addToExternrefTable0(e);
            wasm.__wbindgen_exn_store(idx);
            return null;
        }
    }

    function isLikeNone(x) {
        return x === undefined || x === null;
    }

    function makeMutClosure(arg0, arg1, f) {
        const state = { a: arg0, b: arg1, cnt: 1 };
        const real = (...args) => {

            // First up with a closure we increment the internal reference
            // count. This ensures that the Rust closure environment won't
            // be deallocated while we're invoking it.
            state.cnt++;
            const a = state.a;
            state.a = 0;
            try {
                return f(a, state.b, ...args);
            } finally {
                state.a = a;
                real._wbg_cb_unref();
            }
        };
        real._wbg_cb_unref = () => {
            if (--state.cnt === 0) {
                wasm.__wbindgen_destroy_closure(state.a, state.b);
                state.a = 0;
                CLOSURE_DTORS.unregister(state);
            }
        };
        CLOSURE_DTORS.register(real, state, state);
        return real;
    }

    function passArrayF32ToWasm0(arg, malloc) {
        const ptr = malloc(arg.length * 4, 4) >>> 0;
        getFloat32ArrayMemory0().set(arg, ptr / 4);
        WASM_VECTOR_LEN = arg.length;
        return ptr;
    }

    function passStringToWasm0(arg, malloc, realloc) {
        if (realloc === undefined) {
            const buf = cachedTextEncoder.encode(arg);
            const ptr = malloc(buf.length, 1) >>> 0;
            getUint8ArrayMemory0().subarray(ptr, ptr + buf.length).set(buf);
            WASM_VECTOR_LEN = buf.length;
            return ptr;
        }

        let len = arg.length;
        let ptr = malloc(len, 1) >>> 0;

        const mem = getUint8ArrayMemory0();

        let offset = 0;

        for (; offset < len; offset++) {
            const code = arg.charCodeAt(offset);
            if (code > 0x7F) break;
            mem[ptr + offset] = code;
        }
        if (offset !== len) {
            if (offset !== 0) {
                arg = arg.slice(offset);
            }
            ptr = realloc(ptr, len, len = offset + arg.length * 3, 1) >>> 0;
            const view = getUint8ArrayMemory0().subarray(ptr + offset, ptr + len);
            const ret = cachedTextEncoder.encodeInto(arg, view);

            offset += ret.written;
            ptr = realloc(ptr, len, offset, 1) >>> 0;
        }

        WASM_VECTOR_LEN = offset;
        return ptr;
    }

    function takeFromExternrefTable0(idx) {
        const value = wasm.__wbindgen_externrefs.get(idx);
        wasm.__externref_table_dealloc(idx);
        return value;
    }

    let cachedTextDecoder = new TextDecoder('utf-8', { ignoreBOM: true });
    cachedTextDecoder.decode();
    function decodeText(bytes) {
        return cachedTextDecoder.decode(bytes);
    }

    const cachedTextEncoder = new TextEncoder();

    if (!('encodeInto' in cachedTextEncoder)) {
        cachedTextEncoder.encodeInto = function (arg, view) {
            const buf = cachedTextEncoder.encode(arg);
            view.set(buf);
            return {
                read: arg.length,
                written: buf.length
            };
        };
    }

    let WASM_VECTOR_LEN = 0;

    let wasmModule, wasmInstance, wasm;
    function __wbg_finalize_init(instance, module) {
        wasmInstance = instance;
        wasm = instance.exports;
        wasmModule = module;
        cachedDataViewMemory0 = null;
        cachedFloat32ArrayMemory0 = null;
        cachedUint32ArrayMemory0 = null;
        cachedUint8ArrayMemory0 = null;
        wasm.__wbindgen_start();
        return wasm;
    }

    async function __wbg_load(module, imports) {
        if (typeof Response === 'function' && module instanceof Response) {
            if (!module.ok) {
                throw new Error(`failed to fetch Wasm: ${module.status} ${module.statusText} fetching '${module.url}'`);
            }

            if (typeof WebAssembly.instantiateStreaming === 'function') {
                try {
                    return await WebAssembly.instantiateStreaming(module, imports);
                } catch (e) {
                    const validResponse = expectedResponseType(module.type);

                    if (validResponse && module.headers.get('Content-Type') !== 'application/wasm') {
                        console.warn("`WebAssembly.instantiateStreaming` failed because your server does not serve Wasm with `application/wasm` MIME type. Falling back to `WebAssembly.instantiate` which is slower. Original error:\n", e);

                    } else { throw e; }
                }
            }

            const bytes = await module.arrayBuffer();
            return await WebAssembly.instantiate(bytes, imports);
        } else {
            const instance = await WebAssembly.instantiate(module, imports);

            if (instance instanceof WebAssembly.Instance) {
                return { instance, module };
            } else {
                return instance;
            }
        }

        function expectedResponseType(type) {
            switch (type) {
                case 'basic': case 'cors': case 'default': return true;
            }
            return false;
        }
    }

    function initSync(module) {
        if (wasm !== undefined) return wasm;


        if (module !== undefined) {
            if (Object.getPrototypeOf(module) === Object.prototype) {
                ({module} = module)
            } else {
                console.warn('using deprecated parameters for `initSync()`; pass a single object instead')
            }
        }

        const imports = __wbg_get_imports();
        if (!(module instanceof WebAssembly.Module)) {
            module = new WebAssembly.Module(module);
        }
        const instance = new WebAssembly.Instance(module, imports);
        return __wbg_finalize_init(instance, module);
    }

    let __wbg_init_promise;
    async function __wbg_init(module_or_path) {
        if (wasm !== undefined) return wasm;
        if (__wbg_init_promise === undefined) {
            __wbg_init_promise = __wbg_init_once(module_or_path);
            __wbg_init_promise.catch(() => { __wbg_init_promise = undefined; });
        }
        return __wbg_init_promise;
    }

    async function __wbg_init_once(module_or_path) {

        if (module_or_path !== undefined) {
            if (Object.getPrototypeOf(module_or_path) === Object.prototype) {
                ({module_or_path} = module_or_path)
            } else {
                console.warn('using deprecated parameters for the initialization function; pass a single object instead')
            }
        }

        if (module_or_path === undefined && script_src !== undefined) {
            module_or_path = script_src.replace(/\.js$/, "_bg.wasm");
        }
        const imports = __wbg_get_imports();

        if (typeof module_or_path === 'string' || (typeof Request === 'function' && module_or_path instanceof Request) || (typeof URL === 'function' && module_or_path instanceof URL)) {
            module_or_path = fetch(module_or_path);
        }

        const { instance, module } = await __wbg_load(await module_or_path, imports);

        return __wbg_finalize_init(instance, module);
    }

    return Object.assign(__wbg_init, { initSync }, exports);
})({ __proto__: null });
