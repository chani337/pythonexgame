// 「한 줄씩 보기」: runs Python once with sys.settrace recording the state
// before every line, so the UI can step forwards and backwards through a run
// that has already finished. Shared by usePyodide and
// scripts/verify-python-tracer.mjs.

export interface TraceFrame {
  /** Stable for the lifetime of one call, so recursive calls stay distinct. */
  id: number;
  name: string;
  /** [variable, displayed value] */
  vars: [string, string][];
}

export interface TraceStep {
  /** 'line': this line is about to run. The others describe what it just did. */
  event: 'line' | 'return' | 'yield' | 'exception' | 'end';
  line: number;
  /** Outermost first; the last one is executing. */
  frames: TraceFrame[];
  /** Calls left out between the first frame and the rest (deep recursion). */
  hiddenFrames: number;
  /** How much of `output` had been printed at this point. */
  outputLength: number;
  /** Return/yield value, or the exception message. */
  value?: string;
}

export interface CodeTrace {
  code: string;
  /** The traced call ("solution([1, 2])"); undefined when the whole file was traced. */
  call?: string;
  /** Set by the caller when the traced call is a test case. */
  expected?: string;
  steps: TraceStep[];
  output: string;
  /** str() of the call's result, as the test harness compares it. */
  result?: string;
  error?: string;
  /** Recording stopped early: too many steps, or too long. */
  stopped?: 'steps' | 'time';
}

export const TRACE_MAX_STEPS = 1000;
export const TRACE_MAX_SECONDS = 5;

// Tracing runs line-by-line Python for library internals too, and arrays have
// no useful one-line form, so these are refused up front. Word boundaries
// matter: a plain includes('np.') also matches `inp.split()`.
export const usesUntraceableLibrary = (code: string) =>
  /\b(numpy|pandas|matplotlib)\b|\b(np|pd|plt)\./.test(code.replace(/#.*$/gm, ''));

// Defines _pq_trace(code, call, max_steps, max_seconds) -> JSON string.
//
// - Values are formatted here instead of with repr(): repr() would run the
//   student's own __repr__ (which can print, fail on a half-built object, or
//   be slow) and has no size limit.
// - Bare `except:` is compiled as `except Exception:`. Otherwise it would
//   swallow _Stop, and since CPython drops a trace function that raised,
//   `while True: try: ... except: ...` would then freeze the tab for good.
export const PY_TRACER = String.raw`
def _pq_make_tracer():
    import ast, dis, enum, io, json, sys, time, traceback, types

    FILE = '<main>'
    MAX_ITEMS = 30
    MAX_CHARS = 300
    MAX_OUTPUT = 20000
    MAX_TOTAL = 4000000
    INNER_FRAMES = 6
    SCALARS = (bool, float, complex, type(None), type(Ellipsis))
    CALLABLES = (types.FunctionType, types.BuiltinFunctionType, types.MethodType)
    LABELS = {'<module>': '전역 변수', '<lambda>': 'lambda', '<genexpr>': '제너레이터 식',
              '<listcomp>': '리스트 컴프리헨션', '<setcomp>': '집합 컴프리헨션', '<dictcomp>': '딕셔너리 컴프리헨션'}

    class _Stop(BaseException):
        pass

    class _BareExcept(ast.NodeTransformer):
        def visit_ExceptHandler(self, node):
            self.generic_visit(node)
            if node.type is None:
                node.type = ast.copy_location(ast.Name('Exception', ast.Load()), node)
            return node

    class _Out(io.StringIO):
        def write(self, s):
            room = MAX_OUTPUT - self.tell()
            if room > 0:
                super().write(s[:room])
            return len(s)

    def clip(s):
        return s if len(s) <= MAX_CHARS else s[:MAX_CHARS] + '…'

    def show_int(v):
        if int.bit_length(v) > 400:
            return '약 %d자리 정수' % (int.bit_length(v) * 0.30103 + 1)
        return int.__repr__(v)

    def show(v, depth, budget):
        budget[0] -= 1
        t = type(v)
        if t is int:
            return show_int(v)
        if t is str or t is bytes:
            return repr(v) if len(v) <= MAX_CHARS else repr(v[:MAX_CHARS]) + '…'
        if t in SCALARS:
            return repr(v)
        if isinstance(v, type):
            return '클래스 ' + v.__name__
        if isinstance(v, CALLABLES):
            return '함수 ' + v.__name__
        if isinstance(v, enum.Enum):
            return t.__name__ + '.' + str(v._name_)
        user = t.__module__ == '__main__'
        for base, left, right in ((list, '[', ']'), (tuple, '(', ')'), (set, '{', '}'), (frozenset, '{', '}'), (dict, '{', '}')):
            if not isinstance(v, base):
                continue
            size = base.__len__(v)
            plain = t is base and base is not frozenset
            if size == 0 and base is set:
                return 'set()' if plain else t.__name__ + '()'
            if depth <= 0 or budget[0] <= 0:
                body = '…' if size else ''
            else:
                fields = getattr(t, '_fields', None) if base is tuple else None
                parts = []
                for i, x in enumerate(base.items(v) if base is dict else base.__iter__(v)):
                    if i >= MAX_ITEMS or budget[0] <= 0:
                        parts.append('… 총 %d개' % size)
                        break
                    if base is dict:
                        parts.append(show(x[0], depth - 1, budget) + ': ' + show(x[1], depth - 1, budget))
                    elif fields and i < len(fields):
                        parts.append(fields[i] + '=' + show(x, depth - 1, budget))
                    else:
                        parts.append(show(x, depth - 1, budget))
                body = ', '.join(parts)
                if base is tuple and size == 1 and plain:
                    body += ','
                if fields:
                    return t.__name__ + '(' + body + ')'
            return left + body + right if plain else t.__name__ + '(' + left + body + right + ')'
        if t.__module__ == 'collections' and t.__name__ == 'deque':
            parts = []
            for i, x in enumerate(v):
                if depth <= 0 or i >= MAX_ITEMS or budget[0] <= 0:
                    parts.append('… 총 %d개' % len(v))
                    break
                parts.append(show(x, depth - 1, budget))
            return 'deque([' + ', '.join(parts) + '])'
        if user:
            if isinstance(v, BaseException):
                return t.__name__ + '(' + ', '.join(show(a, depth - 1, budget) for a in v.args) + ')'
            try:
                attrs = object.__getattribute__(v, '__dict__')
            except AttributeError:
                attrs = {}
            if not attrs:
                return t.__name__ + '()'
            if depth <= 0 or budget[0] <= 0:
                return t.__name__ + '(…)'
            return t.__name__ + '(' + ', '.join(str(k) + '=' + show(x, depth - 1, budget) for k, x in list(attrs.items())[:MAX_ITEMS]) + ')'
        if hasattr(t, '__next__') or t.__module__ == 'itertools':
            return '<' + t.__name__ + '>'
        try:
            s = repr(v)
        except Exception:
            return '<' + t.__name__ + '>'
        return '<' + t.__name__ + '>' if ' at 0x' in s else s

    def display(v):
        try:
            return clip(show(v, 4, [200]))
        except Exception:
            return '<' + type(v).__name__ + '>'

    def is_function(code):
        return bool(code.co_flags & 1)  # CO_OPTIMIZED: not a module or class body

    # Only ever read f_locals of a function. In a module or class body, doing it
    # during a comprehension makes CPython 3.12 reset the loop variable to None,
    # breaking the student's code. A module's f_globals is the same dict without
    # that side effect; a class body has no alternative, so its names are left out.
    def variables(frame, top=False):
        top = top or frame.f_code.co_name == '<module>'
        if not top and not is_function(frame.f_code):
            return []
        out = []
        for k, v in list((frame.f_globals if top else frame.f_locals).items()):
            if k.startswith('__') or k == '.0':
                continue
            # At the top level, defs and imports are the program, not its data.
            if isinstance(v, types.ModuleType) or (top and (isinstance(v, type) or (isinstance(v, CALLABLES) and getattr(v, '__name__', '') != '<lambda>'))):
                continue
            out.append([k, display(v)])
        return out

    def message(e):
        return ''.join(traceback.format_exception_only(type(e), e)).strip()

    def describe(e):
        line = getattr(e, 'lineno', None) if isinstance(e, SyntaxError) else None
        tb = e.__traceback__
        while tb is not None:
            if tb.tb_frame.f_code.co_filename == FILE:
                line = tb.tb_lineno
            tb = tb.tb_next
        if isinstance(e, SyntaxError):
            text = type(e).__name__ + ': ' + str(e.msg)
        else:
            text = message(e)
        return ('%d번째 줄에서 오류가 났어요.\n' % line if line else '') + text

    def trace(code, call, max_steps, max_seconds):
        steps = []
        out = _Out()
        result = {'steps': steps, 'output': ''}
        ids = {}
        # Line ranges of comprehensions. Python 3.12 runs them inside the
        # enclosing frame and reports a 'line' per item, which is noise.
        comps = []
        last_line = {}
        # Frames being unwound by an exception still fire 'return' with None.
        unwinding = set()
        state = {'recording': call is None, 'next': 0, 'total': 0, 'last': None, 'why': None}
        deadline = time.perf_counter() + max_seconds

        def stop(why):
            state['why'] = why
            raise _Stop()

        def frame_id(f):
            if id(f) not in ids:
                ids[id(f)] = state['next']
                state['next'] += 1
            return ids[id(f)]

        def record(frame, event, value=None):
            chain = []
            f = frame
            while f is not None:
                if f.f_code.co_filename == FILE:
                    chain.append(f)
                f = f.f_back
            hidden = max(0, len(chain) - INNER_FRAMES - 1)
            shown = chain[:INNER_FRAMES] + chain[-1:] if hidden else chain
            frames = []
            if call is not None:
                # The module body has already finished; show what it left behind.
                globs = variables(frame, True)
                if globs:
                    frames.append({'id': -1, 'name': LABELS['<module>'], 'vars': globs})
            for f in reversed(shown):
                name = f.f_code.co_name
                if name != '<module>' and not is_function(f.f_code):
                    name = '<클래스 ' + name + '>'
                frames.append({'id': frame_id(f), 'name': LABELS.get(name, name.strip('<>') if name.startswith('<') else name + '()'), 'vars': variables(f)})
            step = {'event': event, 'line': frame.f_lineno, 'frames': frames, 'hiddenFrames': hidden, 'outputLength': out.tell()}
            if value is not None:
                step['value'] = value
            # e.g. 'while True: pass' on one line: nothing to see twice.
            if event == 'line' and step == state['last']:
                return
            if len(steps) >= max_steps:
                stop('steps')
            state['total'] += sum(len(n) + len(v) for fr in frames for n, v in fr['vars'])
            if state['total'] > MAX_TOTAL:
                stop('steps')
            state['last'] = step
            steps.append(step)

        def tracer(frame, event, arg):
            if time.perf_counter() > deadline:
                stop('time')
            code_ = frame.f_code
            if code_.co_filename != FILE:
                return None
            if not state['recording']:
                return tracer
            if event == 'line':
                unwinding.discard(id(frame))
                line, before = frame.f_lineno, last_line.get(id(frame))
                last_line[id(frame)] = line
                if before is not None and any(a <= line <= b and a <= before <= b for a, b in comps):
                    # Still read it: after a callee's step read this frame's
                    # locals, CPython 3.12 writes that (now stale) snapshot
                    # back on the next event unless it is refreshed here.
                    if is_function(code_):
                        frame.f_locals
                    return tracer
                record(frame, 'line')
            elif event == 'exception':
                if id(frame) not in unwinding:
                    unwinding.add(id(frame))
                    # Only where it was raised, not once more per caller.
                    if arg[2] is None or arg[2].tb_next is None or arg[2].tb_next.tb_frame.f_code.co_filename != FILE:
                        record(frame, 'exception', clip(message(arg[1]) if isinstance(arg[1], BaseException) else arg[0].__name__))
            elif event == 'return':
                yielded = dis.opname[code_.co_code[frame.f_lasti]] == 'YIELD_VALUE'
                if id(frame) not in unwinding or yielded:
                    if code_.co_name == '<module>':
                        record(frame, 'end')
                    elif yielded:
                        record(frame, 'yield', display(arg))
                    elif is_function(code_):
                        record(frame, 'return', display(arg))
                if not yielded:
                    ids.pop(id(frame), None)
                    last_line.pop(id(frame), None)
                    unwinding.discard(id(frame))
            return tracer

        ns = {'__name__': '__main__', '__builtins__': __builtins__}
        saved = sys.stdout, sys.stderr
        try:
            tree = ast.fix_missing_locations(_BareExcept().visit(ast.parse(code, FILE)))
            comps.extend((n.lineno, n.end_lineno) for n in ast.walk(tree) if isinstance(n, (ast.ListComp, ast.SetComp, ast.DictComp)))
            program = compile(tree, FILE, 'exec')
            expression = compile(call, '<call>', 'eval') if call is not None else None
            sys.stdout = sys.stderr = out
            sys.settrace(tracer)
            exec(program, ns)
            if expression is not None:
                state['recording'] = True
                value = eval(expression, ns)
                sys.settrace(None)
                result['result'] = str(value)
        except _Stop:
            result['stopped'] = state['why']
        except SystemExit:
            pass
        except BaseException as e:
            sys.settrace(None)
            result['error'] = describe(e)
        finally:
            sys.settrace(None)
            sys.stdout, sys.stderr = saved
        result['output'] = out.getvalue()
        return json.dumps(result, ensure_ascii=False)

    return trace

_pq_trace = _pq_make_tracer()
`;
