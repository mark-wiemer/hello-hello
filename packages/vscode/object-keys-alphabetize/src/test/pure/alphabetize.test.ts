import * as assert from 'assert';
import * as ts from 'typescript';
import {
    alphabetizeObjectLiteralAtOffset,
    alphabetizeObjectLiterals,
    createSourceFile,
    findObjectLiteralAtOffset,
    getPropertyName,
    renderObjectLiteral,
    replaceRange,
} from '../../alphabetize';

describe('object key alphabetization', () => {
    let nestedSource: string;

    before(() => {
        nestedSource = [
            'const example = {',
            '  zebra: 1,',
            '  nested: {',
            '    yellow: 2,',
            '    alpha: 1',
            '  },',
            '  apple: 3',
            '};',
        ].join('\n');
    });

    beforeEach(() => {
        assert.strictEqual(typeof nestedSource, 'string');
    });

    describe('replaceRange', () => {
        it('replaces only the selected source range', () => {
            assert.strictEqual(replaceRange('abcde', 1, 4, 'XYZ'), 'aXYZe');
        });

        it('supports insertion and deletion', () => {
            assert.strictEqual(replaceRange('abc', 1, 1, 'X'), 'aXbc');
            assert.strictEqual(replaceRange('abc', 1, 2, ''), 'ac');
        });
    });

    describe('createSourceFile', () => {
        it('parses JavaScript and TypeScript syntax', () => {
            const sourceFile = createSourceFile(
                'const value: { z: 1; a: 2 } = { z: 1, a: 2 };',
            );

            assert.strictEqual(sourceFile.statements.length, 1);
            assert.strictEqual(sourceFile.parseDiagnostics.length, 0);
        });

        it('preserves Windows line endings for rendering decisions', () => {
            const sourceFile = createSourceFile('const value = {\r\n  z: 1,\r\n  a: 2\r\n};');

            assert.strictEqual(sourceFile.text.includes('\r\n'), true);
        });
    });

    describe('findObjectLiteralAtOffset', () => {
        it('finds the smallest object literal containing the offset', () => {
            const sourceFile = createSourceFile(nestedSource);
            const nestedStart = nestedSource.indexOf('yellow');
            const object = findObjectLiteralAtOffset(sourceFile, nestedStart);

            assert.ok(object);
            assert.strictEqual(
                nestedSource.slice(object.getStart(sourceFile), object.end),
                '{\n    yellow: 2,\n    alpha: 1\n  }',
            );
        });

        it('returns undefined outside object literals', () => {
            const sourceFile = createSourceFile('const value = 1;');

            assert.strictEqual(findObjectLiteralAtOffset(sourceFile, 4), undefined);
        });

        it('does not treat a TypeScript object type as an object literal', () => {
            const source =
                'const value: { z: 1; a: 2 } = { z: 1, a: 2 };';
            const sourceFile = createSourceFile(source);
            const typeOffset = source.indexOf('z: 1');
            const object = findObjectLiteralAtOffset(sourceFile, typeOffset);

            assert.ok(object);
            assert.strictEqual(
                source.slice(object.getStart(sourceFile), object.end),
                '{ z: 1, a: 2 }',
            );
        });
    });

    describe('getPropertyName', () => {
        let sourceFile: ts.SourceFile;
        let source: string;

        before(() => {
            source =
                'const value = { identifier: 1, "string-key": 2, 3: 3, method() {}, get getter() { return 1; } };';
            sourceFile = createSourceFile(source);
        });

        it('reads identifier property names', () => {
            const object = findObjectLiteralAtOffset(sourceFile, source.indexOf('identifier'));
            assert.ok(object);
            assert.strictEqual(getPropertyName(object.properties[0], sourceFile), 'identifier');
        });

        it('reads string and numeric property names', () => {
            const object = findObjectLiteralAtOffset(
                sourceFile,
                sourceFile.text.indexOf('string-key'),
            );
            assert.ok(object);
            assert.strictEqual(getPropertyName(object.properties[1], sourceFile), 'string-key');
            assert.strictEqual(getPropertyName(object.properties[2], sourceFile), '3');
        });
    });

    describe('renderObjectLiteral', () => {
        it('alphabetizes inline object properties', () => {
            const source = 'const value = { z: 1, a: 2 };';
            const sourceFile = createSourceFile(source);
            const object = findObjectLiteralAtOffset(sourceFile, source.indexOf('z'));

            assert.ok(object);
            assert.strictEqual(
                renderObjectLiteral(object, source, sourceFile),
                '{ a: 2, z: 1 }',
            );
        });

        it('alphabetizes multiline properties and preserves trailing commas', () => {
            const source = ['const value = {', '  z: 1,', '  a: 2,', '};'].join('\n');
            const sourceFile = createSourceFile(source);
            const object = findObjectLiteralAtOffset(sourceFile, source.indexOf('z'));

            assert.ok(object);
            assert.strictEqual(
                renderObjectLiteral(object, source, sourceFile),
                ['const value = {', '  a: 2,', '  z: 1,', '};'].join('\n'),
            );
        });

        it('sorts nested object literals recursively', () => {
            const sourceFile = createSourceFile(nestedSource);
            const object = findObjectLiteralAtOffset(sourceFile, nestedSource.indexOf('zebra'));

            assert.ok(object);
            assert.strictEqual(
                renderObjectLiteral(object, nestedSource, sourceFile),
                [
                    '{',
                    '  apple: 3,',
                    '  nested: {',
                    '    alpha: 1,',
                    '    yellow: 2',
                    '  },',
                    '  zebra: 1',
                    '}',
                ].join('\n'),
            );
        });

        it('leaves comment-bearing object literals unchanged', () => {
            const source = [
                'const value = {',
                '  // Keep z beside this comment.',
                '  z: 1,',
                '  a: 2',
                '};',
            ].join('\n');
            const sourceFile = createSourceFile(source);
            const object = findObjectLiteralAtOffset(sourceFile, source.indexOf('z'));

            assert.ok(object);
            assert.strictEqual(renderObjectLiteral(object, source, sourceFile), [
                '{',
                '  // Keep z beside this comment.',
                '  z: 1,',
                '  a: 2',
                '}',
            ].join('\n'));
        });
    });

    describe('alphabetizeObjectLiteralAtOffset', () => {
        it('returns unchanged source when no object is at the offset', () => {
            const source = 'const value = 1;';

            assert.strictEqual(alphabetizeObjectLiteralAtOffset(source, 4), source);
        });

        it('alphabetizes the smallest object at the source offset', () => {
            assert.strictEqual(
                alphabetizeObjectLiteralAtOffset(nestedSource, nestedSource.indexOf('yellow')),
                [
                    'const example = {',
                    '  zebra: 1,',
                    '  nested: {',
                    '    alpha: 1,',
                    '    yellow: 2',
                    '  },',
                    '  apple: 3',
                    '};',
                ].join('\n'),
            );
        });
    });

    describe('alphabetizeObjectLiterals', () => {
        it('alphabetizes separate object literals and nested objects', () => {
            const source = [
                'const first = { z: 1, a: 2 };',
                'const second = {',
                '  yellow: true,',
                '  nested: { d: 4, b: 2 },',
                '  alpha: false',
                '};',
            ].join('\n');

            assert.strictEqual(
                alphabetizeObjectLiterals(source),
                [
                    'const first = { a: 2, z: 1 };',
                    'const second = {',
                    '  alpha: false,',
                    '  nested: { b: 2, d: 4 },',
                    '  yellow: true',
                    '};',
                ].join('\n'),
            );
        });

        it('leaves sources without object literals unchanged', () => {
            const source = 'const value = 1;';

            assert.strictEqual(alphabetizeObjectLiterals(source), source);
        });
    });
});
