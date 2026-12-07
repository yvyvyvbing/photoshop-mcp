/* ============================================================
 * Photoshop MCP - system.jsx
 * 系统域：连接状态 / 历史记录 / 撤销重做 / 播放动作 / 文档列表
 * ============================================================ */
PS.domains = PS.domains || {};

PS.domains.system = {
    status: function (a) {
        var activeName = null;
        var activeSize = null;
        if (app.documents.length > 0) {
            activeName = app.activeDocument.name;
            activeSize = {
                width: PS.r2(PS.px(app.activeDocument.width)),
                height: PS.r2(PS.px(app.activeDocument.height))
            };
        }
        return {
            connected: true,
            app: String(app.name),
            version: String(app.version),
            documentCount: app.documents.length,
            activeDocument: activeName,
            activeSize: activeSize,
            foreground: PS.colorInfo(app.foregroundColor),
            background: PS.colorInfo(app.backgroundColor),
            fonts: app.fonts.length
        };
    },

    history: function (a) {
        var doc = PS.docByRef(a.document);
        var states = [];
        var current = -1;
        for (var i = 0; i < doc.historyStates.length; i++) {
            var state = doc.historyStates[i];
            var isCurrent = state === doc.activeHistoryState;
            if (isCurrent) {
                current = i;
            }
            states.push({ index: i, name: String(state.name), current: isCurrent });
        }
        return { document: doc.name, current: current, count: states.length, states: states };
    },

    undo: function (a) {
        var doc = PS.docByRef(a.document);
        var steps = Math.max(1, Math.round(PS.n(a.steps, 1)));
        var state = doc.activeHistoryState;
        var current = 0;
        for (var i = 0; i < doc.historyStates.length; i++) {
            if (doc.historyStates[i] === state) {
                current = i;
                break;
            }
        }
        var target = Math.max(0, current - steps);
        doc.activeHistoryState = doc.historyStates[target];
        return { from: current, to: target, name: String(doc.historyStates[target].name) };
    },

    redo: function (a) {
        var doc = PS.docByRef(a.document);
        var steps = Math.max(1, Math.round(PS.n(a.steps, 1)));
        var state = doc.activeHistoryState;
        var current = 0;
        for (var i = 0; i < doc.historyStates.length; i++) {
            if (doc.historyStates[i] === state) {
                current = i;
                break;
            }
        }
        var target = Math.min(doc.historyStates.length - 1, current + steps);
        doc.activeHistoryState = doc.historyStates[target];
        return { from: current, to: target, name: String(doc.historyStates[target].name) };
    },

    run_action: function (a) {
        var action = String(a.action || "");
        var set = String(a.set || "");
        if (!action || !set) {
            throw new Error("需要提供 action（动作名）与 set（动作组名）");
        }
        app.doAction(action, set);
        return { action: action, set: set };
    },

    list_actions: function (a) {
        var sets = [];
        try {
            if (app.actionSets) {
                for (var i = 0; i < app.actionSets.length; i++) {
                    var set = app.actionSets[i];
                    var actions = [];
                    for (var j = 0; j < set.actions.length; j++) {
                        actions.push(String(set.actions[j].name));
                    }
                    sets.push({ name: String(set.name), actions: actions });
                }
                return { count: sets.length, sets: sets, available: true };
            }
        } catch (e) {
            return {
                count: 0,
                sets: [],
                available: false,
                note: "读取动作面板失败：" + e.message
            };
        }
        return {
            count: 0,
            sets: [],
            available: false,
            note: "当前 Photoshop 版本不提供 app.actionSets 接口，无法枚举动作；仍可直接调用 ps_run_action 播放已知动作"
        };
    }
};
