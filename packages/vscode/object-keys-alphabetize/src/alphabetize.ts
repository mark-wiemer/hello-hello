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

export {
    createSourceFile,
    findObjectLiteralAtOffset,
    getPropertyName,
    replaceRange,
};
