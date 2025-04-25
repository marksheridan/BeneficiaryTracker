import { useQuery } from "@tanstack/react-query";
import { AppLayout } from "@/components/layout/app-layout";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { Loader2 } from "lucide-react";

export default function ReportsPage() {
  const { data: stats, isLoading: isStatsLoading } = useQuery({
    queryKey: ["/api/dashboard/stats"],
  });

  const { data: distribution, isLoading: isDistributionLoading } = useQuery({
    queryKey: ["/api/dashboard/scheme-distribution"],
  });
  
  const { data: locationData, isLoading: isLocationLoading } = useQuery({
    queryKey: ["/api/dashboard/location-distribution"],
  });

  const isLoading = isStatsLoading || isDistributionLoading || isLocationLoading;

  const COLORS = ['#3B82F6', '#10B981', '#6366F1', '#F59E0B', '#EF4444', '#EC4899', '#8B5CF6', '#6D28D9', '#0EA5E9', '#14B8A6'];
  
  // Calculate completion rate based on completed vs pending schemes
  const completedSchemes = stats?.completedSchemes || 0;
  const pendingSanctions = stats?.pendingSanctions || 0;
  const totalSanctions = completedSchemes + pendingSanctions;
  const completionRate = totalSanctions > 0 ? Math.round((completedSchemes / totalSanctions) * 100) : 0;

  return (
    <AppLayout>
      <div className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle>Reports Overview</CardTitle>
            <CardDescription>Analytical reports based on scheme sanctions and completions.</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex justify-center items-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
              </div>
            ) : (
              <Tabs defaultValue="distribution">
                <TabsList className="mb-6">
                  <TabsTrigger value="distribution">Scheme Distribution</TabsTrigger>
                  <TabsTrigger value="completions">Scheme Completions</TabsTrigger>
                  <TabsTrigger value="locations">Location Distribution</TabsTrigger>
                </TabsList>
                
                <TabsContent value="distribution">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-lg font-medium mb-4">Component Distribution</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={distribution}
                              cx="50%"
                              cy="50%"
                              labelLine={true}
                              outerRadius={70}
                              fill="#8884d8"
                              dataKey="percentage"
                              nameKey="name"
                              label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                            >
                              {distribution?.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value}%`, name]} />
                            <Legend layout="vertical" verticalAlign="middle" align="right" />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-4">Component Allocation</h3>
                      <div className="space-y-4">
                        {distribution?.map((item, index) => (
                          <div key={item.id}>
                            <div className="flex items-center justify-between">
                              <div className="text-sm font-medium text-gray-900">{item.name}</div>
                              <div className="text-sm font-medium text-gray-500">{item.percentage}%</div>
                            </div>
                            <div className="mt-2 w-full bg-gray-200 rounded-full h-2.5">
                              <div 
                                className={`h-2.5 rounded-full`} 
                                style={{ 
                                  width: `${item.percentage}%`,
                                  backgroundColor: COLORS[index % COLORS.length]
                                }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="completions">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-lg font-medium mb-4">Scheme Completion Rate</h3>
                      <div className="p-6 bg-gray-50 rounded-lg text-center">
                        <div className="text-5xl font-bold text-primary mb-2">{completionRate}%</div>
                        <div className="text-gray-500 mb-4">Overall completion rate</div>
                        <Progress value={completionRate} className="h-3" />
                      </div>
                      
                      <div className="mt-6 grid grid-cols-2 gap-4 text-center">
                        <div className="bg-green-50 p-4 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{stats?.completedSchemes || 0}</div>
                          <div className="text-gray-500 text-sm">Completed</div>
                        </div>
                        <div className="bg-yellow-50 p-4 rounded-lg">
                          <div className="text-2xl font-bold text-yellow-600">{stats?.pendingSanctions || 0}</div>
                          <div className="text-gray-500 text-sm">Pending</div>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-4">Sanctions by Component</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart
                            data={distribution}
                            margin={{
                              top: 5,
                              right: 30,
                              left: 40,
                              bottom: 30,
                            }}
                          >
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis 
                              dataKey="name" 
                              angle={-45} 
                              textAnchor="end" 
                              height={70}
                              interval={0}
                            />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="count" name="Number of Sanctions" fill="#3B82F6" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="locations">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div>
                      <h3 className="text-lg font-medium mb-4">Top Locations Distribution</h3>
                      <div className="h-64">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={locationData}
                              cx="50%"
                              cy="50%"
                              labelLine={true}
                              outerRadius={70}
                              fill="#8884d8"
                              dataKey="percentage"
                              nameKey="location"
                              label={({ percent }) => `${(percent * 100).toFixed(0)}%`}
                            >
                              {locationData?.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                              ))}
                            </Pie>
                            <Tooltip formatter={(value, name) => [`${value}%`, name]} />
                            <Legend layout="vertical" verticalAlign="middle" align="right" />
                          </PieChart>
                        </ResponsiveContainer>
                      </div>
                      
                      <div className="mt-6">
                        <h3 className="text-lg font-medium mb-4">Location Bar Chart</h3>
                        <div className="h-64">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                              data={locationData}
                              margin={{
                                top: 5,
                                right: 20,
                                left: 20,
                                bottom: 30,
                              }}
                            >
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis 
                                dataKey="location" 
                                angle={-45} 
                                textAnchor="end" 
                                height={70}
                                interval={0}
                              />
                              <YAxis />
                              <Tooltip />
                              <Bar dataKey="count" name="Number of Sanctions" fill="#3B82F6">
                                {locationData?.map((entry, index) => (
                                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                              </Bar>
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                    
                    <div>
                      <h3 className="text-lg font-medium mb-4">Location-wise Sanctions</h3>
                      <div className="space-y-4">
                        {locationData?.map((item, index) => (
                          <div key={index}>
                            <div className="flex items-center justify-between">
                              <div className="text-sm font-medium text-gray-900">{item.location || 'Unknown'}</div>
                              <div className="text-sm font-medium text-gray-500">{item.count} sanctions</div>
                            </div>
                            <div className="mt-2 w-full bg-gray-200 rounded-full h-2.5">
                              <div 
                                className={`h-2.5 rounded-full`} 
                                style={{ 
                                  width: `${item.percentage}%`,
                                  backgroundColor: COLORS[index % COLORS.length]
                                }}
                              ></div>
                            </div>
                          </div>
                        ))}
                      </div>
                      
                      <div className="mt-6 p-6 bg-gray-50 rounded-lg">
                        <h3 className="text-lg font-medium mb-4">Location Statistics</h3>
                        <div className="grid grid-cols-2 gap-4">
                          <div className="bg-blue-50 p-4 rounded-lg text-center">
                            <div className="text-2xl font-bold text-blue-600">
                              {locationData?.length || 0}
                            </div>
                            <div className="text-gray-500 text-sm">Unique Locations</div>
                          </div>
                          <div className="bg-green-50 p-4 rounded-lg text-center">
                            <div className="text-2xl font-bold text-green-600">
                              {locationData && locationData.length > 0 
                                ? locationData[0].location 
                                : 'N/A'}
                            </div>
                            <div className="text-gray-500 text-sm">Top Location</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </TabsContent>
              </Tabs>
            )}
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
