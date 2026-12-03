import * as ts from 'typescript';

function replaceRange(
    source: string,
    start: number,
    end: number,
    replacement: string,
): string {
    return source.slice(0, start) + replacement + source.slice(end);
}

function createSourceFile(source: string): ts.SourceFile {
    return ts.createSourceFile(
        'object.ts',
        source,
        ts.ScriptTarget.Latest,
        true,
        ts.ScriptKind.TS,
    );
}

function findObjectLiteralAtOffset(
    sourceFile: ts.SourceFile,
    offset: number,
): ts.ObjectLiteralExpression | undefined {
    let result: ts.ObjectLiteralExpression | undefined;

    function visit(node: ts.Node): void {
        if (
            ts.isObjectLiteralExpression(node) &&
            node.getStart(sourceFile) <= offset &&
            offset <= node.end
        ) {
            if (
                !result ||
                node.end - node.getStart(sourceFile) <
                    result.end - result.getStart(sourceFile)
            ) {
                result = node;
            }
        }
        ts.forEachChild(node, visit);
    }

    visit(sourceFile);
    return result;
}

function getPropertyName(
    property: ts.ObjectLiteralElementLike,
    sourceFile: ts.SourceFile,
): string {
    if ('name' in property && property.name) {
        const name = property.name;
        if (
            ts.isIdentifier(name) ||
            ts.isStringLiteral(name) ||
            ts.isNumericLiteral(name)
        ) {
            return name.text;
        }
        return name.getText(sourceFile);
    }

    return property.getText(sourceFile);
}

function getNestedObjectLiterals(
    property: ts.ObjectLiteralElementLike,
    sourceFile: ts.SourceFile,
): ts.ObjectLiteralExpression[] {
    const result: ts.ObjectLiteralExpression[] = [];

    function visit(node: ts.Node): void {
        if (ts.isObjectLiteralExpression(node)) {
            result.push(node);
        }
        ts.forEachChild(node, visit);
    }

    visit(property);
    return result;
}

function renderObjectLiteral(
    object: ts.ObjectLiteralExpression,
    source: string,
    sourceFile: ts.SourceFile,
): string {
    if (object.properties.length === 0) {
        return source.slice(object.getStart(sourceFile), object.end);
    }

    const original = source.slice(object.getStart(sourceFile), object.end);
    if (original.includes('//') || original.includes('/*')) {
        return original;
    }

    const newline = source.includes('\r\n') ? '\r\n' : '\n';
    const isMultiline = original.includes('\n') || original.includes('\r');
    const properties = [...object.properties].sort((a, b) =>
        getPropertyName(a, sourceFile).localeCompare(
            getPropertyName(b, sourceFile),
            undefined,
            { sensitivity: 'base' },
        ),
    );

    const renderedProperties = properties.map((property) => {
        let text = source.slice(property.getStart(sourceFile), property.end);
        const nestedObjects = getNestedObjectLiterals(property, sourceFile);

        nestedObjects
            .sort((a, b) => b.getStart(sourceFile) - a.getStart(sourceFile))
            .forEach((nested) => {
                text = replaceRange(
                    text,
                    nested.getStart(sourceFile) - property.getStart(sourceFile),
                    nested.end - property.getStart(sourceFile),
                    renderObjectLiteral(nested, source, sourceFile),
                );
            });

        return text;
    });

    if (!isMultiline) {
        return `{ ${renderedProperties.join(', ')} }`;
    }

    const firstPropertyStart = properties[0].getStart(sourceFile);
    const lineStart = source.lastIndexOf('\n', firstPropertyStart - 1) + 1;
    const indentation =
        source.slice(lineStart, firstPropertyStart).match(/[ \t]*$/)?.[0] ??
        '';

    const closingStart = source.lastIndexOf('\n', object.end - 1) + 1;
    const closingIndentation =
        source.slice(closingStart, object.end).match(/^[ \t]*/)?.[0] ?? '';
    const originalLastProperty =
        object.properties[object.properties.length - 1];
    const hasTrailingComma = source
        .slice(originalLastProperty.end, object.end)
        .includes(',');

    return (
        '{' +
        newline +
        indentation +
        renderedProperties.join(',' + newline + indentation) +
        (hasTrailingComma ? ',' : '') +
        newline +
        closingIndentation +
        '}'
    );
}

function getOuterObjectLiterals(
    sourceFile: ts.SourceFile,
): ts.ObjectLiteralExpression[] {
    const objects: ts.ObjectLiteralExpression[] = [];

    function visit(node: ts.Node): void {
        if (ts.isObjectLiteralExpression(node)) {
            objects.push(node);
        }
        ts.forEachChild(node, visit);
    }

    visit(sourceFile);

    return objects.filter(
        (candidate) =>
            !objects.some(
                (parent) =>
                    parent !== candidate &&
                    parent.getStart(sourceFile) <=
                        candidate.getStart(sourceFile) &&
                    candidate.end <= parent.end,
            ),
    );
}

function alphabetizeObjectLiteralAtOffset(
    source: string,
    offset: number,
): string {
    const sourceFile = createSourceFile(source);
    const object = findObjectLiteralAtOffset(sourceFile, offset);

    if (!object) {
        return source;
    }

    return replaceRange(
        source,
        object.getStart(sourceFile),
        object.end,
        renderObjectLiteral(object, source, sourceFile),
    );
}

function alphabetizeObjectLiterals(source: string): string {
    const sourceFile = createSourceFile(source);
    const objects = getOuterObjectLiterals(sourceFile);
    let result = source;

    objects
        .sort((a, b) => b.getStart(sourceFile) - a.getStart(sourceFile))
        .forEach((object) => {
            result = replaceRange(
                result,
                object.getStart(sourceFile),
                object.end,
                renderObjectLiteral(object, source, sourceFile),
            );
        });

    return result;
}

export {
    alphabetizeObjectLiteralAtOffset,
    alphabetizeObjectLiterals,
    createSourceFile,
    findObjectLiteralAtOffset,
    getPropertyName,
    renderObjectLiteral,
    replaceRange,
};
