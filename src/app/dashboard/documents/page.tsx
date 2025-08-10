import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Download, FileText, PlusCircle, Trash2 } from 'lucide-react';

const documents = [
  { name: 'Community Bylaws.pdf', category: 'Governing Documents', date: '2023-01-15' },
  { name: 'Annual Budget 2024.xlsx', category: 'Financials', date: '2023-12-01' },
  { name: 'Pool Usage Rules.pdf', category: 'Community Rules', date: '2023-05-20' },
  { name: 'Architectural Request Form.docx', category: 'Forms', date: '2023-02-10' },
  { name: 'Meeting Minutes - Q3 2023.pdf', category: 'Meeting Minutes', date: '2023-10-05' },
];

export default function DocumentsPage() {
  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold font-headline">Document Repository</h1>
          <p className="text-muted-foreground">Find all important HOA documents and forms here.</p>
        </div>
        <Button>
          <PlusCircle className="mr-2 h-4 w-4" />
          Upload Document
        </Button>
      </div>
      
      <Card className="shadow-md">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>File Name</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Date Uploaded</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {documents.map((doc) => (
                <TableRow key={doc.name}>
                  <TableCell className="font-medium flex items-center gap-2">
                    <FileText className="h-4 w-4 text-primary" />
                    {doc.name}
                  </TableCell>
                  <TableCell>{doc.category}</TableCell>
                  <TableCell>{doc.date}</TableCell>
                  <TableCell className="text-right">
                    <Button variant="ghost" size="icon">
                      <Download className="h-4 w-4" />
                    </Button>
                    <Button variant="ghost" size="icon" className="text-destructive">
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
